#!/usr/bin/env node
// Reference library of human-made design work.
// Images are measured with pixel maths (palette, lightness, saturation); nothing here asks a model.
//
//   library.mjs add <url|file>... [--tags a,b] [--credit "Name"] [--source <page url>] [--note "..."]
//   library.mjs pinterest <board url> [--limit 25] [--tags a,b]
//   library.mjs arena <channel url|slug> [--limit 50] [--tags a,b]
//   library.mjs page <url> [--limit 20] [--min 500] [--tags a,b]
//   library.mjs annotate <id> [--tags a,b] [--note "..."] [--credit "Name"]
//   library.mjs list [--tags a,b] [--json]
//   library.mjs sheet [--tags a,b] [--page 1] [--out sheet.png]
//   library.mjs remove <id>
//
// Library lives in ./design-library (override with --lib <dir> or DESIGN_LIBRARY).

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, parseArgs, mimeFor } from './lib/browser.mjs';

const args = parseArgs(process.argv.slice(2), ['json']);
const [cmd, ...rest] = args._;
const LIB = path.resolve(args.lib || process.env.DESIGN_LIBRARY || 'design-library');
const INDEX = path.join(LIB, 'index.json');
const UA = 'Mozilla/5.0 (compatible; design-library/1.0)';
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif' };

const tagsOf = (s) => (typeof s === 'string' ? s.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean) : []);

async function loadIndex() {
  if (!existsSync(INDEX)) return { version: 1, refs: [] };
  return JSON.parse(await readFile(INDEX, 'utf8'));
}
async function saveIndex(ix) {
  await mkdir(path.join(LIB, 'refs'), { recursive: true });
  await writeFile(INDEX, JSON.stringify(ix, null, 2) + '\n');
}

async function getText(url) {
  const res = await fetch(url, { headers: { 'user-agent': UA, accept: '*/*' }, redirect: 'follow' });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res.text();
}

async function getImage(src) {
  if (/^https?:/i.test(src)) {
    const res = await fetch(src, { headers: { 'user-agent': UA, accept: 'image/*' }, redirect: 'follow' });
    if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${src}`);
    const type = (res.headers.get('content-type') || '').split(';')[0].trim();
    if (!type.startsWith('image/')) throw new Error(`not an image (${type || 'unknown type'}): ${src}`);
    return { buf: Buffer.from(await res.arrayBuffer()), type };
  }
  const type = mimeFor(src);
  if (!type.startsWith('image/')) throw new Error(`not an image file: ${src}`);
  return { buf: await readFile(src), type };
}

// --- pixel measurement (runs in a blank browser page, no network) -------------------
let browser, page;
async function measurer() {
  if (!page) {
    browser = await launch();
    page = await browser.newPage();
    await page.setContent('<!doctype html><title>measure</title>');
  }
  return page;
}

async function measure(buf, type) {
  const p = await measurer();
  const url = `data:${type};base64,${buf.toString('base64')}`;
  return p.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const W = img.naturalWidth, H = img.naturalHeight;
    const s = Math.min(1, 96 / Math.max(W, H));
    const w = Math.max(1, Math.round(W * s)), h = Math.max(1, Math.round(H * s));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const px = [];
    let L = 0, S = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      px.push([r, gg, b]);
      const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
      L += (0.2126 * r + 0.7152 * gg + 0.0722 * b) / 255;
      S += mx === 0 ? 0 : (mx - mn) / mx;
    }
    // k-means, k=6, seeded deterministically along the luminance ramp.
    const k = 6;
    const sorted = [...px].sort((a, b) => (a[0] * 2 + a[1] * 7 + a[2]) - (b[0] * 2 + b[1] * 7 + b[2]));
    let cent = Array.from({ length: k }, (_, i) => [...sorted[Math.floor(((i + 0.5) / k) * sorted.length)]]);
    let counts = [];
    for (let it = 0; it < 12; it++) {
      const sum = cent.map(() => [0, 0, 0, 0]);
      for (const q of px) {
        let best = 0, bd = Infinity;
        for (let j = 0; j < k; j++) {
          const m = cent[j], dd = (q[0] - m[0]) ** 2 + (q[1] - m[1]) ** 2 + (q[2] - m[2]) ** 2;
          if (dd < bd) { bd = dd; best = j; }
        }
        const t = sum[best]; t[0] += q[0]; t[1] += q[1]; t[2] += q[2]; t[3]++;
      }
      cent = sum.map((t, j) => (t[3] ? [t[0] / t[3], t[1] / t[3], t[2] / t[3]] : cent[j]));
      counts = sum.map((t) => t[3]);
    }
    const hex = (m) => '#' + m.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
    // merge near-identical clusters, sort by share
    const pal = [];
    cent.forEach((m, j) => {
      if (!counts[j]) return;
      const near = pal.find((q) => Math.hypot(q.m[0] - m[0], q.m[1] - m[1], q.m[2] - m[2]) < 24);
      if (near) near.n += counts[j]; else pal.push({ m, n: counts[j] });
    });
    pal.sort((a, b) => b.n - a.n);
    return {
      width: W, height: H,
      palette: pal.map((q) => ({ hex: hex(q.m), share: +(q.n / px.length).toFixed(3) })),
      lightness: +(L / px.length).toFixed(3),
      saturation: +(S / px.length).toFixed(3),
    };
  }, url);
}

function siteOf(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'local'; } }

async function addOne(ix, src, meta = {}, minSide = 0) {
  const { buf, type } = await getImage(src);
  const sha1 = createHash('sha1').update(buf).digest('hex');
  const dupe = ix.refs.find((r) => r.sha1 === sha1);
  if (dupe) return { skipped: `already in library as ${dupe.id}` };
  if (type === 'image/svg+xml') return { skipped: 'svg not supported' };
  const m = await measure(buf, type);
  if (Math.min(m.width, m.height) < minSide) return { skipped: `too small (${m.width}x${m.height})` };
  const id = 'r' + sha1.slice(0, 7);
  const file = path.join('refs', id + (EXT[type] || path.extname(src) || '.img'));
  await mkdir(path.join(LIB, 'refs'), { recursive: true });
  await writeFile(path.join(LIB, file), buf);
  const source = meta.source || (/^https?:/i.test(src) ? src : '');
  const ref = {
    id, file, image: /^https?:/i.test(src) ? src : '', source, site: siteOf(source || src),
    title: meta.title || '', credit: meta.credit || '', tags: meta.tags || [], note: meta.note || '',
    addedAt: new Date().toISOString().slice(0, 10), ...m, sha1,
  };
  ix.refs.push(ref);
  return { ref };
}

async function addMany(items, minSide = 0, max = Infinity) {
  const ix = await loadIndex();
  let added = 0;
  for (const it of items) {
    if (added >= max) break;
    try {
      const r = await addOne(ix, it.src, it, minSide);
      if (r.ref) { added++; console.log(`+ ${r.ref.id}  ${r.ref.width}x${r.ref.height}  ${r.ref.palette.slice(0, 4).map((p) => p.hex).join(' ')}  ${it.title || it.src}`.slice(0, 160)); }
      else console.log(`- skipped: ${r.skipped}  ${it.src}`.slice(0, 160));
    } catch (e) { console.log(`! failed: ${e.message}`.slice(0, 200)); }
    await saveIndex(ix); // keep progress if a later one dies
  }
  console.log(`\n${added} added, ${ix.refs.length} in library (${LIB})`);
}

const unescape = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// --- sources ----------------------------------------------------------------------
async function fromPinterest(board, limit) {
  const u = new URL(board);
  const rss = `${u.origin}${u.pathname.replace(/\/+$/, '')}.rss`;
  const xml = await getText(rss);
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const body = m[1];
    const pick = (t) => unescape((body.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1] || '').trim();
    const img = (unescape(body).match(/<img[^>]+src="([^"]+)"/) || [])[1];
    if (!img) continue;
    // RSS carries thumbnails; ask the CDN for the large rendition.
    items.push({ src: img.replace(/\/\d+x(\d+)?\//, '/736x/'), title: pick('title'), source: pick('link') });
    if (items.length >= limit) break;
  }
  if (!items.length) throw new Error(`No pins found in ${rss}. Secret boards and some regions have no feed: collect pin image URLs through Chrome instead (see references/library.md).`);
  return items;
}

async function fromArena(ref, limit) {
  const slug = ref.replace(/\/+$/, '').split('/').pop();
  const data = JSON.parse(await getText(`https://api.are.na/v2/channels/${slug}/contents?per=${Math.min(limit, 100)}`));
  return (data.contents || []).filter((b) => b.image).slice(0, limit).map((b) => ({
    src: b.image.original?.url || b.image.display?.url,
    title: b.title || '', source: b.source?.url || `https://www.are.na/block/${b.id}`,
  }));
}

async function fromPage(url, limit) {
  const html = await getText(url);
  const found = new Set();
  const abs = (s) => { try { return new URL(unescape(s.trim()), url).href; } catch { return null; } };
  for (const m of html.matchAll(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/gi)) found.add(abs(m[1]));
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0];
    const srcset = (tag.match(/\b(?:data-)?srcset=["']([^"']+)["']/i) || [])[1];
    if (srcset) {
      const best = srcset.split(',').map((c) => c.trim().split(/\s+/)).sort((a, b) => parseFloat(b[1] || 0) - parseFloat(a[1] || 0))[0];
      if (best?.[0]) { found.add(abs(best[0])); continue; }
    }
    const src = (tag.match(/\b(?:data-src|src)=["']([^"']+)["']/i) || [])[1];
    if (src && !src.startsWith('data:')) found.add(abs(src));
  }
  const title = unescape((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
  return [...found].filter((u) => u && !/\.svg(\?|$)/i.test(u)).slice(0, limit * 3).map((src) => ({ src, title, source: url }));
}

// --- views ------------------------------------------------------------------------
function filter(ix) {
  const want = tagsOf(args.tags);
  return want.length ? ix.refs.filter((r) => want.every((t) => r.tags.includes(t))) : ix.refs;
}

async function sheet() {
  const ix = await loadIndex();
  const per = 20, pg = Math.max(1, parseInt(args.page || '1', 10));
  const all = filter(ix);
  const refs = all.slice((pg - 1) * per, pg * per);
  if (!refs.length) { console.log('Nothing to show.'); return; }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;padding:20px;background:#f3f1ec;font:12px/1.35 ui-sans-serif,system-ui,Helvetica,Arial,sans-serif;color:#1b1b1b;width:1560px;box-sizing:border-box}
    .g{display:grid;grid-template-columns:repeat(5,1fr);gap:16px}
    figure{margin:0;background:#fff;padding:8px}
    .im{height:300px;display:flex;align-items:center;justify-content:center;background:#e7e4dd}
    .im img{max-width:100%;max-height:300px;display:block}
    .sw{display:flex;height:10px;margin:8px 0 6px}.sw i{display:block}
    b{font-size:13px} .t{color:#666;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
  </style><div class="g">${refs.map((r) => `<figure><div class="im"><img src="${esc(pathToFileURL(path.join(LIB, r.file)).href)}"></div>
    <div class="sw">${r.palette.map((p) => `<i style="background:${p.hex};flex:${p.share}"></i>`).join('')}</div>
    <b>${r.id}</b> · ${esc(r.site)}${r.credit ? ' · ' + esc(r.credit) : ''}<div class="t">${esc(r.tags.join(', ') || 'untagged')}</div></figure>`).join('')}</div>`;
  const tmp = path.join(LIB, '.sheet.html');
  await writeFile(tmp, html);
  const b = await launch();
  const p = await b.newPage({ viewport: { width: 1560, height: 900 } });
  await p.goto(pathToFileURL(tmp).href);
  await p.waitForLoadState('load');
  const out = path.resolve(args.out || path.join(LIB, `sheet-${pg}.png`));
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
  await rm(tmp, { force: true });
  console.log(`${out}\nshowing ${refs.length} of ${all.length}${all.length > pg * per ? ` (next: --page ${pg + 1})` : ''}`);
}

// --- main -------------------------------------------------------------------------
const meta = { tags: tagsOf(args.tags), credit: typeof args.credit === 'string' ? args.credit : '', note: typeof args.note === 'string' ? args.note : '', source: typeof args.source === 'string' ? args.source : '' };
const limit = parseInt(args.limit || '0', 10);

try {
  if (cmd === 'add' && rest.length) {
    await addMany(rest.map((src) => ({ src, ...meta })));
  } else if (cmd === 'pinterest' && rest[0]) {
    await addMany((await fromPinterest(rest[0], limit || 25)).map((i) => ({ ...meta, ...i })), 300);
  } else if (cmd === 'arena' && rest[0]) {
    await addMany((await fromArena(rest[0], limit || 50)).map((i) => ({ ...meta, ...i })), 300);
  } else if (cmd === 'page' && rest[0]) {
    const n = limit || 20;
    const items = (await fromPage(rest[0], n)).map((i) => ({ ...meta, ...i }));
    await addMany(items, parseInt(args.min || '500', 10), n);
  } else if (cmd === 'annotate' && rest[0]) {
    const ix = await loadIndex();
    const r = ix.refs.find((x) => x.id === rest[0]);
    if (!r) throw new Error(`no reference ${rest[0]}`);
    if (typeof args.tags === 'string') r.tags = [...new Set([...r.tags, ...tagsOf(args.tags)])];
    if (typeof args.note === 'string') r.note = args.note;
    if (typeof args.credit === 'string') r.credit = args.credit;
    await saveIndex(ix);
    console.log(`${r.id}: [${r.tags.join(', ')}] ${r.note}`);
  } else if (cmd === 'list') {
    const refs = filter(await loadIndex());
    if (args.json) console.log(JSON.stringify(refs, null, 2));
    else {
      for (const r of refs) console.log(`${r.id}  ${String(r.width + 'x' + r.height).padEnd(10)} L${r.lightness.toFixed(2)} S${r.saturation.toFixed(2)}  ${r.palette.slice(0, 4).map((p) => p.hex).join(' ')}  [${r.tags.join(', ')}]  ${r.credit || r.site}${r.note ? '  — ' + r.note : ''}`);
      console.log(`\n${refs.length} reference(s) in ${LIB}`);
    }
  } else if (cmd === 'sheet') {
    await sheet();
  } else if (cmd === 'remove' && rest[0]) {
    const ix = await loadIndex();
    const r = ix.refs.find((x) => x.id === rest[0]);
    if (!r) throw new Error(`no reference ${rest[0]}`);
    await rm(path.join(LIB, r.file), { force: true });
    ix.refs = ix.refs.filter((x) => x !== r);
    await saveIndex(ix);
    console.log(`removed ${r.id}`);
  } else {
    console.log((await readFile(new URL(import.meta.url), 'utf8')).split('\n').slice(1, 16).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exitCode = cmd ? 1 : 0;
  }
} catch (e) {
  console.error('error: ' + e.message);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
}
