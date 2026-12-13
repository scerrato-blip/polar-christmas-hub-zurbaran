import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const qrSrc = path.join(ROOT, 'node_modules', 'qrcode-generator', 'qrcode.js');
const qrDest = path.join(ROOT, 'public', 'js', 'vendor', 'qrcode.js');

if (!fs.existsSync(qrSrc)) {
  throw new Error('Missing qrcode-generator in node_modules. Run npm install first.');
}
fs.mkdirSync(path.dirname(qrDest), { recursive: true });
fs.copyFileSync(qrSrc, qrDest);

const banksPath = path.join(ROOT, 'public', 'data', 'curriculum-banks.js');
if (!fs.existsSync(banksPath)) {
  throw new Error('Missing public/data/curriculum-banks.js. Run npm run sync-banks.');
}

const logoPath = path.join(ROOT, 'public', 'assets', 'cerrato-logo.jpg');
if (!fs.existsSync(logoPath)) {
  throw new Error('Missing public/assets/cerrato-logo.jpg.');
}

console.log('✅ Build complete: vendor qrcode.js copied and standalone banks/assets verified.');
