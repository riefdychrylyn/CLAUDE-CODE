#!/usr/bin/env node
// Render a design.html to PNG (and optionally PDF) at the exact canvas size.
//
//   render.mjs <design.html> [--out out.png] [--scale 2] [--pdf] [--grid]
//
// The canvas is the element with class "canvas". --scale multiplies pixel density
// (1 for a quick look, 2+ for delivery). --grid draws the layout grid over the design.

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { launch, parseArgs } from './lib/browser.mjs';

const args = parseArgs(process.argv.slice(2), ['pdf', 'grid']);
const file = args._[0];
if (!file) { console.error('usage: render.mjs <design.html> [--out out.png] [--scale 2] [--pdf] [--grid]'); process.exit(1); }

const scale = Math.max(1, parseFloat(args.scale || '2'));
const src = path.resolve(file);
const out = path.resolve(args.out || path.join(path.dirname(src), args.grid ? 'grid.png' : 'out.png'));

const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 }, deviceScaleFactor: scale });
  const failed = [];
  page.on('requestfailed', (r) => failed.push(r.url()));
  await page.goto(pathToFileURL(src).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle').catch(() => {});
  if (args.grid) await page.evaluate(() => document.documentElement.classList.add('grid'));

  const canvas = page.locator('.canvas').first();
  if (!(await canvas.count())) throw new Error('No element with class "canvas" in ' + file);
  const box = await canvas.boundingBox();
  const w = Math.round(box.width), h = Math.round(box.height);
  await page.setViewportSize({ width: w, height: h });
  await canvas.screenshot({ path: out });
  console.log(`${out}  ${w * scale}x${h * scale}px (canvas ${w}x${h} @${scale}x)`);

  if (args.pdf) {
    const pdf = out.replace(/\.[a-z]+$/i, '') + '.pdf';
    await page.addStyleTag({ content: `@page{size:${w}px ${h}px;margin:0} html,body{margin:0!important;padding:0!important;background:none!important}` });
    await page.pdf({ path: pdf, width: `${w}px`, height: `${h}px`, printBackground: true, pageRanges: '1' });
    console.log(`${pdf}  vector text, RGB`);
  }
  if (failed.length) console.log(`warning: ${failed.length} resource(s) failed to load:\n  ` + [...new Set(failed)].slice(0, 8).join('\n  '));
} catch (e) {
  console.error('error: ' + e.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
