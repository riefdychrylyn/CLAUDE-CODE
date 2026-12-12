#!/usr/bin/env node
// Measure a design.html against typographic and layout rules. Pure measurement, no model.
//
//   check.mjs <design.html> [--scale 2] [--json]
//
// Exit code 1 if any ERROR. Opt an element out with data-check="off"
// (use for deliberate rule-breaking, and say why in the design notes).

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, parseArgs } from './lib/browser.mjs';

const args = parseArgs(process.argv.slice(2), ['json']);
const file = args._[0];
if (!file) { console.error('usage: check.mjs <design.html> [--scale 2] [--json]'); process.exit(1); }
const exportScale = Math.max(1, parseFloat(args.scale || '2'));

const browser = await launch();
const findings = [];
const add = (level, rule, msg, where = '') => findings.push({ level, rule, msg, where });

try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: 1 });
  const failed = [];
  page.on('requestfailed', (r) => failed.push(r.url()));
  await page.goto(pathToFileURL(path.resolve(file)).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle').catch(() => {});
  for (const u of new Set(failed)) add('ERROR', 'resource', `failed to load ${u}`);

  const canvas = page.locator('.canvas').first();
  if (!(await canvas.count())) throw new Error('No element with class "canvas" in ' + file);
  const box = await canvas.boundingBox();
  await page.setViewportSize({ width: Math.ceil(box.width), height: Math.ceil(box.height) });

  // ---- collect facts in the page ----
  const facts = await page.evaluate(() => {
    const canvas = document.querySelector('.canvas');
    const cr = canvas.getBoundingClientRect();
    const label = (el, text) => {
      const cls = typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '';
      return `${el.tagName.toLowerCase()}${cls} "${text.slice(0, 32)}${text.length > 32 ? '…' : ''}"`;
    };
    const off = (el) => el.closest('[data-check="off"]');
    const parseColor = (c) => {
      const m = c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const p = m[1].split(/[,\s/]+/).filter(Boolean).map(parseFloat);
      return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] };
    };
    const fontAvailable = (family) => {
      const s = document.createElement('span');
      s.textContent = 'mmmmmmmmmmlliWQ@0123';
      s.style.cssText = 'position:absolute;left:-9999px;top:0;font-size:72px;white-space:nowrap';
      document.body.appendChild(s);
      const w = (ff) => { s.style.fontFamily = ff; return s.getBoundingClientRect().width; };
      const ok = w(`"${family}", monospace`) !== w('monospace') || w(`"${family}", serif`) !== w('serif');
      s.remove();
      return ok;
    };

    // text elements = elements that directly own visible text
    const owners = new Map();
    const tw = document.createTreeWalker(canvas, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('script,style,title,desc')) continue;
      if (!owners.has(el)) owners.set(el, []);
      owners.get(el).push(n);
    }
    const generic = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded']);
    const texts = [];
    const famSeen = new Map();
    for (const [el, nodes] of owners) {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      let opacity = 1;
      for (let a = el; a && a !== document.documentElement; a = a.parentElement) opacity *= parseFloat(getComputedStyle(a).opacity);
      if (opacity < 0.02) continue;
      const range = document.createRange();
      range.setStartBefore(nodes[0]); range.setEndAfter(nodes[nodes.length - 1]);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
      if (!rects.length) continue;
      const x0 = Math.min(...rects.map((r) => r.left)), y0 = Math.min(...rects.map((r) => r.top));
      const x1 = Math.max(...rects.map((r) => r.right)), y1 = Math.max(...rects.map((r) => r.bottom));
      const tops = [...new Set(rects.map((r) => Math.round(r.top / 4)))];
      const text = nodes.map((n) => n.nodeValue).join(' ').replace(/\s+/g, ' ').trim();
      const svg = el instanceof SVGElement;
      const col = parseColor(svg ? cs.fill : (cs.webkitTextFillColor || cs.color));
      const family = cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
      if (!famSeen.has(family)) famSeen.set(family, generic.has(family.toLowerCase()) ? true : fontAvailable(family));

      // widow: last word alone on the final line
      let widow = false;
      const last = nodes[nodes.length - 1];
      const words = [...last.nodeValue.matchAll(/\S+/g)];
      if (tops.length >= 3 && words.length >= 2) {
        const top = (m) => { const r = document.createRange(); r.setStart(last, m.index); r.setEnd(last, m.index + m[0].length); return Math.round(r.getBoundingClientRect().top / 4); };
        widow = top(words[words.length - 1]) !== top(words[words.length - 2]);
      }
      const fs = parseFloat(cs.fontSize);
      texts.push({
        where: label(el, text), off: !!off(el), text, chars: text.length, lines: tops.length,
        rect: { x: x0 - cr.left, y: y0 - cr.top, w: x1 - x0, h: y1 - y0 },
        fontSize: fs, family, weight: parseInt(cs.fontWeight, 10) || 400,
        color: col, opacity,
        letterSpacing: cs.letterSpacing === 'normal' ? 0 : parseFloat(cs.letterSpacing) / fs,
        lineHeight: cs.lineHeight === 'normal' ? null : parseFloat(cs.lineHeight) / fs,
        upper: cs.textTransform === 'uppercase' || (/[A-Z]{4,}/.test(text) && text === text.toUpperCase()),
        align: cs.textAlign, justify: cs.textAlign === 'justify', hyphens: cs.hyphens,
        clipped: (cs.overflow !== 'visible' || cs.textOverflow === 'ellipsis') && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1),
        widow,
      });
    }

    const images = [...canvas.querySelectorAll('img')].map((img) => {
      const r = img.getBoundingClientRect();
      const cs = getComputedStyle(img);
      return {
        where: `img ${(img.getAttribute('src') || '').split('/').pop().slice(0, 40)}`, off: !!off(img),
        ok: img.complete && img.naturalWidth > 0, nw: img.naturalWidth, nh: img.naturalHeight,
        w: r.width, h: r.height, fit: cs.objectFit,
      };
    });
    // machine-made tells that can be detected from styles
    const tells = [];
    const pure = new Set(['rgb(0, 0, 0)', 'rgb(255, 255, 255)']);
    const pureSeen = new Set();
    for (const el of [canvas, ...canvas.querySelectorAll('*')]) {
      if (off(el) || el instanceof SVGElement) continue;
      const cs = getComputedStyle(el);
      const name = el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '');
      if ((cs.webkitBackgroundClip === 'text' || cs.backgroundClip === 'text') && /gradient/.test(cs.backgroundImage)) tells.push({ rule: 'gradient-text', where: name, msg: 'gradient-filled text; use one solid colour and get emphasis from size or weight' });
      if ((cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none')) tells.push({ rule: 'glass', where: name, msg: 'backdrop blur (glass panel); use a flat panel in a palette colour or fix the image' });
      const stripe = [['Left', cs.borderLeftWidth, cs.borderRightWidth], ['Right', cs.borderRightWidth, cs.borderLeftWidth]].find(([, a, b]) => parseFloat(a) > 1 && parseFloat(b) === 0 && parseFloat(cs.borderTopWidth) === 0 && parseFloat(cs.borderBottomWidth) === 0);
      if (stripe) tells.push({ rule: 'side-stripe', where: name, msg: 'coloured stripe down one side of a block; group with space, a full rule above, or nothing' });
      if (owners.has(el) && cs.textShadow !== 'none' && parseFloat(cs.webkitTextStrokeWidth) > 0) tells.push({ rule: 'effects', where: name, msg: 'text has both outline and shadow; pick neither, or one' });
      if (pure.has(cs.backgroundColor) && el.getBoundingClientRect().width * el.getBoundingClientRect().height > cr.width * cr.height * 0.1) pureSeen.add(cs.backgroundColor === 'rgb(0, 0, 0)' ? '#000' : '#fff');
      if (owners.has(el) && pure.has(cs.color)) pureSeen.add(cs.color === 'rgb(0, 0, 0)' ? '#000' : '#fff');
    }
    if (pureSeen.size) tells.push({ rule: 'pure-neutral', where: '', msg: `${[...pureSeen].join(' and ')} used as-is; tint neutrals slightly toward the palette (a warm paper, an ink with some colour in it)` });
    return {
      tells,
      cw: cr.width, ch: cr.height, texts, images,
      fonts: [...famSeen].map(([family, ok]) => ({ family, ok })),
    };
  });

  // ---- screenshot with text hidden, to read what sits behind each text block ----
  await page.addStyleTag({ content: `.canvas, .canvas *{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important;caret-color:transparent!important} .canvas svg text, .canvas svg tspan{fill:transparent!important;stroke:transparent!important}` });
  const shot = await canvas.screenshot({ type: 'png' });
  const bgPage = await browser.newPage();
  await bgPage.setContent('<!doctype html><title>bg</title>');
  const bgs = await bgPage.evaluate(async ({ url, rects }) => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
    return rects.map((r) => {
      const x = Math.max(0, Math.floor(r.x)), y = Math.max(0, Math.floor(r.y));
      const w = Math.min(c.width - x, Math.ceil(r.w)), h = Math.min(c.height - y, Math.ceil(r.h));
      if (w < 1 || h < 1) return [];
      const d = g.getImageData(x, y, w, h).data;
      const step = Math.max(1, Math.floor(Math.sqrt((w * h) / 600)));
      const out = [];
      for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) { const i = (yy * w + xx) * 4; out.push([d[i], d[i + 1], d[i + 2]]); }
      return out;
    });
  }, { url: 'data:image/png;base64,' + shot.toString('base64'), rects: facts.texts.map((t) => t.rect) });

  // ---- rules ----
  const short = Math.min(facts.cw, facts.ch);
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  const isLarge = (t) => t.fontSize >= short * 0.026 || (t.weight >= 700 && t.fontSize >= short * 0.02);
  const live = facts.texts.filter((t) => !t.off);

  for (const f of facts.fonts) if (!f.ok) add('ERROR', 'font', `"${f.family}" is not loading; the browser is substituting a fallback`);

  live.forEach((t) => {
    const samples = bgs[facts.texts.indexOf(t)];
    // contrast: value that 90% of the area behind the text meets or beats
    if (t.color && samples.length) {
      const a = t.color.a * t.opacity;
      const cr = samples.map((bg) => ratio([t.color.r * a + bg[0] * (1 - a), t.color.g * a + bg[1] * (1 - a), t.color.b * a + bg[2] * (1 - a)], bg)).sort((x, y) => x - y);
      const p10 = cr[Math.floor(cr.length * 0.1)], med = cr[Math.floor(cr.length / 2)];
      const need = isLarge(t) ? 3 : 4.5;
      t.contrast = +p10.toFixed(2);
      if (p10 < Math.min(need, 3)) add('ERROR', 'contrast', `${p10.toFixed(1)}:1 in its weakest area (median ${med.toFixed(1)}:1); needs ${need}:1`, t.where);
      else if (p10 < need - 0.05) add('WARN', 'contrast', `${p10.toFixed(1)}:1 in its weakest area; small text wants ${need}:1`, t.where);
    }
    // inside the canvas, off the edges
    const { x, y, w, h } = t.rect;
    // line boxes are taller than the glyphs; discount the empty band above and below
    const pad = Math.min(t.fontSize * 0.12, h / 4);
    const gap = Math.min(x, y + pad, facts.cw - (x + w), facts.ch - (y + h - pad));
    if (gap < -1) add('ERROR', 'bounds', `runs ${Math.round(-gap)}px off the canvas`, t.where);
    else if (gap < short * 0.03) add('WARN', 'margin', `${Math.round(gap)}px from the edge; keep text at least ${Math.round(short * 0.03)}px in, or mark a deliberate bleed with data-check="off"`, t.where);
    if (t.clipped) add('ERROR', 'clipped', 'text is cut off by its container', t.where);
    if (t.fontSize < short * 0.0165) add('WARN', 'size', `${t.fontSize.toFixed(0)}px is small for this canvas; body floor is about ${Math.ceil(short * 0.0165)}px`, t.where);
    if (t.upper && !isLarge(t) && t.letterSpacing < 0.03 && t.chars >= 4) add('WARN', 'tracking', 'small capitals set without letter-spacing; add 0.05–0.12em', t.where);
    if (t.lines >= 2 && t.lineHeight !== null) {
      if (!isLarge(t) && (t.lineHeight < 1.2 || t.lineHeight > 1.75)) add('WARN', 'leading', `line-height ${t.lineHeight.toFixed(2)} on running text; aim for 1.3–1.55`, t.where);
      if (isLarge(t) && t.fontSize >= short * 0.06 && t.lineHeight > 1.25) add('WARN', 'leading', `line-height ${t.lineHeight.toFixed(2)} on display type; tighten to 0.9–1.15`, t.where);
    }
    if (t.lines >= 3) {
      const cpl = t.chars / t.lines;
      if (cpl > 80) add('WARN', 'measure', `about ${Math.round(cpl)} characters per line; keep under 75`, t.where);
      if (t.justify && t.hyphens !== 'auto') add('WARN', 'justify', 'justified without hyphenation leaves rivers; set ragged-right or enable hyphens', t.where);
    }
    if (t.widow) add('WARN', 'widow', 'last line is a single word; rebreak or edit the copy', t.where);
  });

  // system-level
  const fams = [...new Set(live.map((t) => t.family))];
  if (fams.length > 2) add('WARN', 'families', `${fams.length} typefaces in use (${fams.join(', ')}); two is the usual ceiling`);
  const sizes = [...new Set(live.map((t) => Math.round(t.fontSize)))].sort((a, b) => b - a);
  if (sizes.length > 6) add('WARN', 'scale', `${sizes.length} different type sizes (${sizes.join(', ')}px); consolidate to a scale of 3–5`);
  if (live.length >= 2) {
    const bySize = new Map();
    live.forEach((t) => bySize.set(Math.round(t.fontSize), (bySize.get(Math.round(t.fontSize)) || 0) + t.chars));
    const body = [...bySize].sort((a, b) => b[1] - a[1])[0][0];
    if (sizes[0] / body < 2 && sizes[0] !== body) add('WARN', 'hierarchy', `largest type is only ${(sizes[0] / body).toFixed(1)}× the main text size; hierarchy reads flat below about 2.5×`);
    if (sizes[0] === body && live.length >= 3) add('WARN', 'hierarchy', 'everything is one size; nothing leads');
  }
  const lefts = [];
  live.filter((t) => ['left', 'start', 'justify'].includes(t.align)).forEach((t) => { if (!lefts.some((l) => Math.abs(l - t.rect.x) <= 3)) lefts.push(t.rect.x); });
  if (lefts.length > 4) add('WARN', 'alignment', `text starts on ${lefts.length} different left edges (${lefts.map(Math.round).sort((a, b) => a - b).join(', ')}px); align to fewer axes`);

  for (const t of facts.tells) add('WARN', t.rule, t.msg, t.where);

  for (const im of facts.images.filter((i) => !i.off)) {
    if (!im.ok) { add('ERROR', 'image', 'did not load', im.where); continue; }
    const eff = im.fit === 'cover' ? Math.min(im.nw / im.w, im.nh / im.h) : im.fit === 'contain' ? Math.max(im.nw / im.w, im.nh / im.h) : im.nw / im.w;
    if (eff < 0.98) add('ERROR', 'resolution', `source is ${im.nw}×${im.nh} but is shown at ${Math.round(im.w)}×${Math.round(im.h)}; it will look soft`, im.where);
    else if (eff < exportScale * 0.98) add('WARN', 'resolution', `only ${eff.toFixed(1)}× the display size; export at ${exportScale}× wants ${Math.round(im.w * exportScale)}×${Math.round(im.h * exportScale)}`, im.where);
    if (im.fit === 'fill' && Math.abs(im.nw / im.nh - im.w / im.h) / (im.nw / im.nh) > 0.02) add('ERROR', 'distortion', 'image is stretched; use object-fit: cover or contain', im.where);
  }

  // ---- report ----
  const errors = findings.filter((f) => f.level === 'ERROR').length, warns = findings.length - errors;
  if (args.json) {
    console.log(JSON.stringify({ canvas: { w: facts.cw, h: facts.ch }, typefaces: fams, sizes, errors, warnings: warns, findings, text: live.map((t) => ({ where: t.where, fontSize: t.fontSize, family: t.family, contrast: t.contrast, lines: t.lines })) }, null, 2));
  } else {
    console.log(`canvas ${facts.cw}×${facts.ch} · ${live.length} text blocks · typefaces: ${fams.join(', ') || 'none'} · sizes: ${sizes.join(', ')}px`);
    for (const f of findings.sort((a, b) => a.level.localeCompare(b.level))) console.log(`${f.level.padEnd(5)} ${f.rule.padEnd(13)} ${f.where ? f.where + ': ' : ''}${f.msg}`);
    console.log(findings.length ? `\n${errors} error(s), ${warns} warning(s)` : 'clean: no errors or warnings');
  }
  if (errors) process.exitCode = 1;
} catch (e) {
  console.error('error: ' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
