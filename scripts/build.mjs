import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const qrCandidates = [
  path.join(ROOT, 'node_modules', 'qrcode-generator', 'dist', 'qrcode.js'),
  path.join(ROOT, 'node_modules', 'qrcode-generator', 'qrcode.js')
];
const qrDest = path.join(ROOT, 'public', 'js', 'vendor', 'qrcode.js');

fs.mkdirSync(path.dirname(qrDest), { recursive: true });
for (const qrSrc of qrCandidates) {
  if (fs.existsSync(qrSrc) && fs.statSync(qrSrc).size > 5000) {
    fs.copyFileSync(qrSrc, qrDest);
    break;
  }
}

if (!fs.existsSync(qrDest) || fs.statSync(qrDest).size <= 5000) {
  throw new Error('Missing or empty public/js/vendor/qrcode.js (> 5000 bytes required).');
}

const banksPath = path.join(ROOT, 'public', 'data', 'curriculum-banks.js');
if (!fs.existsSync(banksPath)) {
  throw new Error('Missing public/data/curriculum-banks.js. Run npm run sync-banks.');
}

const logoPath = path.join(ROOT, 'public', 'assets', 'cerrato-logo.jpg');
if (!fs.existsSync(logoPath)) {
  throw new Error('Missing public/assets/cerrato-logo.jpg.');
}

console.log('✅ Build complete: vendor qrcode.js copied/verified and standalone banks/assets verified.');
