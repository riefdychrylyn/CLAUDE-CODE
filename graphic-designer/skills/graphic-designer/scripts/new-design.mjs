#!/usr/bin/env node
// Start a design: designs/<slug>/ with brief.md, design.html and assets/.
//
//   new-design.mjs <slug> --format <name>     (see the list below)
//   new-design.mjs <slug> --size 1200x1600
//   new-design.mjs --formats

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from './lib/browser.mjs';

// [width, height, export scale, note]
export const FORMATS = {
  'ig-portrait': [1080, 1350, 2, 'Instagram / Facebook feed 4:5'],
  'ig-square': [1080, 1080, 2, 'Square feed post 1:1'],
  'story': [1080, 1920, 2, 'Story / Reel / TikTok cover 9:16; keep text out of the top 250px and bottom 340px'],
  'landscape-ad': [1200, 628, 2, 'Link ad / OG image 1.91:1'],
  'x-post': [1600, 900, 2, '16:9 post or slide'],
  'yt-thumb': [1280, 720, 2, 'YouTube thumbnail'],
  'a4': [1240, 1754, 2, 'A4 portrait, 300 dpi at 2x'],
  'a3': [1754, 2480, 2, 'A3 portrait, 300 dpi at 2x'],
  'a5': [874, 1240, 2, 'A5 portrait, 300 dpi at 2x'],
  'poster-18x24': [1800, 2400, 3, '18x24 in poster, 300 dpi at 3x'],
  'poster-24x36': [1800, 2700, 4, '24x36 in poster, 300 dpi at 4x'],
  'dl-flyer': [650, 1299, 2, 'DL flyer 99x210 mm, about 330 dpi at 2x'],
  'banner-3x1': [1500, 500, 2, 'Web / profile banner 3:1'],
};

const args = parseArgs(process.argv.slice(2), ['formats']);
if (args.formats || !args._[0]) {
  console.log('usage: new-design.mjs <slug> --format <name> | --size WxH\n');
  for (const [k, [w, h, s, note]] of Object.entries(FORMATS)) console.log(`  ${k.padEnd(14)} ${String(w + 'x' + h).padEnd(10)} export ${s}x  ${note}`);
  process.exit(args.formats ? 0 : 1);
}

const slug = args._[0].toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
let w, h, scale = 2, note = 'custom size';
if (typeof args.size === 'string' && /^\d+x\d+$/i.test(args.size)) [w, h] = args.size.toLowerCase().split('x').map(Number);
else if (FORMATS[args.format]) [w, h, scale, note] = FORMATS[args.format];
else { console.error(`Unknown format "${args.format}". Run with --formats.`); process.exit(1); }

const dir = path.resolve('designs', slug);
if (existsSync(path.join(dir, 'design.html'))) { console.error(`${dir} already has a design.html; pick another slug.`); process.exit(1); }
await mkdir(path.join(dir, 'assets'), { recursive: true });

const here = path.dirname(fileURLToPath(import.meta.url));
const tpl = await readFile(path.join(here, '..', 'templates', 'design.html'), 'utf8');
await writeFile(path.join(dir, 'design.html'), tpl.replaceAll('{{TITLE}}', slug).replaceAll('{{W}}', w).replaceAll('{{H}}', h).replaceAll('{{U}}', +(Math.min(w, h) / 100).toFixed(2)));
if (!existsSync(path.join(dir, 'brief.md'))) {
  await writeFile(path.join(dir, 'brief.md'), `# Brief: ${slug}\n\nFormat: ${args.format || 'custom'} · ${w}x${h}px · export ${scale}x · ${note}\n\n## The job\n\n## Audience\n\n## Single message\n\n## Copy (exact, in order of importance)\n\n## Mandatories\n\n## Tone and references\n\n## Deliverables\n\n## Open questions\n\n## Concept\n\n## Asset list\n`);
}
console.log(`${dir}\n  brief.md\n  design.html  ${w}x${h}px, export at ${scale}x (${note})\n  assets/`);
