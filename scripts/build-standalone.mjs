import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
let js = fs.readFileSync(path.join(root, 'bundle.js'), 'utf8');
js = js.replace(/\n?\/\/# sourceMappingURL=.*$/m, '');

if (js.includes('</script>')) {
  throw new Error('The bundle contains a closing script tag and cannot be inlined.');
}

const output = html.replace('<script src="./bundle.js"></script>', `<script>\n${js}\n  </script>`);
if (output === html) {
  throw new Error('Could not find the bundle script tag in index.html.');
}
fs.writeFileSync(path.join(root, 'pelican-bike.html'), output);
console.log(`✓ standalone page written (${(output.length / 1024).toFixed(0)} kB)`);
