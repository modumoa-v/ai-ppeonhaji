// 원본 그림(raw/pic) → site/pic. node tools/pics.mjs
import fs from 'node:fs'; import { createRequire } from 'node:module';
const sharp = createRequire(new URL('../../app/package.json', import.meta.url))('sharp');
fs.mkdirSync('site/pic', { recursive: true });
for (const f of fs.readdirSync('raw/pic')) { const o = `site/pic/${f.replace('.png', '.webp')}`; await sharp(`raw/pic/${f}`).webp({ quality: 82 }).toFile(o); console.log(o, fs.statSync(o).size >> 10, 'KB'); }
