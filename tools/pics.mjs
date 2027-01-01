// 원본 그림(raw/pic) → site/pic. node tools/pics.mjs
// room.webp(첫 화면과 공유 그림), 이름-stare.webp(들이민 얼굴). 이름-wall.webp(벽)와 이름-heads.webp(머리)는 raw/head의 make → build → export.py가 만든다
import fs from 'node:fs'; import { createRequire } from 'node:module';
const sharp = createRequire(new URL(fs.existsSync('node_modules/sharp') ? '../package.json' : '../../app/package.json', import.meta.url))('sharp');
const only = process.argv.slice(2);
await Promise.all(['room', 'interview', 'family', 'live', 'alien'].filter((k) => !only.length || only.includes(k)).map(async (k) => {
  const p = (t) => `raw/pic/${k}${t}.png`;
  if (k === 'room') await sharp(p('-laugh')).webp({ quality: 82 }).toFile('site/pic/room.webp');
  await sharp(p('-stare')).webp({ quality: 82 }).toFile(`site/pic/${k}-stare.webp`);
}));
