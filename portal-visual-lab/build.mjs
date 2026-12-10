// Bundles index.html + scripts into one offline file: dist/Portal-Visual-Lab.html
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
// Re-bundle the Anthropic SDK when dependencies are installed (npm install); otherwise use the committed bundle.
if (existsSync(dir + 'node_modules/esbuild')) {
  const { build } = await import('esbuild');
  await build({ entryPoints: [dir + 'sdk-entry.js'], bundle: true, format: 'iife', platform: 'browser', minify: true, outfile: dir + 'vendor/anthropic-sdk.js', logLevel: 'warning' });
}
let html = readFileSync(dir + 'index.html', 'utf8');
html = html.replace(/<script src="([\w./-]+)"><\/script>/g, (_, f) =>
  `<script>\n${readFileSync(dir + f, 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`);
mkdirSync(dir + 'dist', { recursive: true });
writeFileSync(dir + 'dist/Portal-Visual-Lab.html', html);
console.log('Wrote dist/Portal-Visual-Lab.html', (html.length / 1024).toFixed(0) + ' KB');
