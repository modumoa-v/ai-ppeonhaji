// 그림에서 비워 둔 흰 눈의 자리를 찾는다. node tools/eyes.mjs 그림.png
import fs from 'node:fs'; import { createRequire } from 'node:module';
const sharp = createRequire(new URL(fs.existsSync('node_modules/sharp') ? '../package.json' : '../../app/package.json', import.meta.url))('sharp');
const { data, info } = await sharp(process.argv[2]).removeAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, seen = new Uint8Array(W * H), out = [];
const white = (i) => data[i * 3] > 226 && data[i * 3 + 1] > 226 && data[i * 3 + 2] > 226;
for (let s = 0; s < W * H; s++) { if (seen[s] || !white(s)) continue; const st = [s]; seen[s] = 1; let n = 0, x0 = W, x1 = 0, y0 = H, y1 = 0, sx = 0, sy = 0;
  while (st.length) { const i = st.pop(), x = i % W, y = (i / W) | 0; n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && !seen[j] && white(j)) { seen[j] = 1; st.push(j); } }
  const w = x1 - x0, h = y1 - y0; if (n > 700 && y0 > H * .38 && y1 < H * .56 && w < 130 && h < 130) out.push({ x: Math.round(sx / n), y: Math.round(sy / n), w, h, n }); }
console.log(W, H, out.length); console.log(out.sort((a, b) => a.x - b.x).map((e) => JSON.stringify(e)).join('\n'));
