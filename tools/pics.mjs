// 원본 그림(raw/pic) → site/pic. node tools/pics.mjs
// 자리마다: 이름.webp(웃는 바탕), 이름-heads.webp(머리 띠 셋: 웃음, 돌리는 중, 나를 봄), 이름-stare.webp(들이민 얼굴)
import fs from 'node:fs'; import { createRequire } from 'node:module';
const sharp = createRequire(new URL('../../app/package.json', import.meta.url))('sharp');
const box = { left: 0, top: 510, width: 1024, height: 420 };
const wall = async (f) => { const { data, info } = await sharp(f).extract({ left: 470, top: 560, width: 70, height: 300 }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), m = [0, 0, 0]; for (let k = 0; k < data.length; k += info.channels) for (let c = 0; c < 3; c++) m[c] += data[k + c]; return m.map((v) => v / (data.length / info.channels)); };
const only = process.argv.slice(2);
await Promise.all(['room', 'interview', 'family', 'live', 'alien'].filter((k) => !only.length || only.includes(k)).map(async (k) => {
  const p = (t) => `raw/pic/${k}${t}.png`, say = (f) => console.log(f, fs.statSync(f).size >> 10, 'KB'); if (!fs.existsSync(p('-half')) || !fs.existsSync(p('-laugh'))) return console.log('아직', k);
  const base = await wall(p('-laugh')), rows = [];
  for (const t of ['-laugh', '-half', '']) { const w = await wall(p(t)), g = base.map((b, c) => Math.min(1.12, Math.max(.9, b / w[c]))); if (t !== '-laugh') console.log(k + t, '벽 빛깔 맞춤', g.map((x) => x.toFixed(3)).join(' ')); rows.push(await sharp(p(t)).removeAlpha().extract(box).linear(g, [0, 0, 0]).png().toBuffer()); }
  await sharp({ create: { width: 1024, height: 1260, channels: 3, background: '#000' } }).composite(rows.map((input, r) => ({ input, left: 0, top: 420 * r }))).webp({ quality: 82 }).toFile(`site/pic/${k}-heads.webp`); say(`site/pic/${k}-heads.webp`);
  await sharp(p('-laugh')).webp({ quality: 82 }).toFile(`site/pic/${k}.webp`); say(`site/pic/${k}.webp`);
  await sharp(p('-stare')).webp({ quality: 82 }).toFile(`site/pic/${k}-stare.webp`);
}));
