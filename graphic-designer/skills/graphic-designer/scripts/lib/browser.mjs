// Shared headless-browser helpers. Uses Playwright if present, else playwright-core
// driving the Chrome that is already installed on the machine.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);

export async function launch() {
  let chromium;
  for (const name of ['playwright', 'playwright-core']) {
    try { ({ chromium } = require(name)); break; } catch { /* try next */ }
  }
  if (!chromium) {
    throw new Error('Playwright is not installed. Run `npm install` in the skill\'s scripts folder.');
  }
  const attempts = [{}, { channel: 'chrome' }, { channel: 'msedge' }];
  if (process.env.CHROME_PATH) attempts.push({ executablePath: process.env.CHROME_PATH });
  let lastErr;
  for (const opts of attempts) {
    try { return await chromium.launch(opts); } catch (e) { lastErr = e; }
  }
  throw new Error('No usable browser found (tried bundled Chromium, Chrome, Edge). ' + lastErr.message);
}

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif', '.svg': 'image/svg+xml' };

export function mimeFor(file) { return MIME[path.extname(file).toLowerCase()] || 'application/octet-stream'; }

export async function dataUrl(file) {
  const buf = await readFile(file);
  return `data:${mimeFor(file)};base64,${buf.toString('base64')}`;
}

// Tiny argv parser: positionals + --flag / --key value.
export function parseArgs(argv, booleans = []) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      if (booleans.includes(k) || i + 1 >= argv.length || argv[i + 1].startsWith('--')) out[k] = true;
      else out[k] = argv[++i];
    } else out._.push(a);
  }
  return out;
}
