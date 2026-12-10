// Bundles index.html + scripts into one offline file: dist/Portal-Visual-Lab.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
let html = readFileSync(dir + 'index.html', 'utf8');
html = html.replace(/<script src="([\w.]+)"><\/script>/g, (_, f) =>
  `<script>\n${readFileSync(dir + f, 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`);
mkdirSync(dir + 'dist', { recursive: true });
writeFileSync(dir + 'dist/Portal-Visual-Lab.html', html);
console.log('Wrote dist/Portal-Visual-Lab.html', (html.length / 1024).toFixed(0) + ' KB');
