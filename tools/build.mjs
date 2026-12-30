// site/ 와 src/app.mjs → dist/
import { cpSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
import { pages } from './pages.mjs';
// 묶는 도구(rolldown)는 npm install 로 받은 것을 쓰고, 없으면 옆 폴더 것을 쓴다
const from = existsSync('node_modules/rolldown') ? '../package.json' : '../../app/package.json';
const { build } = await import(pathToFileURL(createRequire(new URL(from, import.meta.url)).resolve('rolldown')).href);
rmSync('dist', { recursive: true, force: true });
cpSync('site', 'dist', { recursive: true });
await build({ input: 'src/app.mjs', output: { file: 'dist/app.js', format: 'esm', minify: true } });
console.log('질문 쪽', pages());
// 새로 올렸을 때 옛 파일이 남아 보이지 않게 이름 뒤에 지문을 붙인다
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const mark = (f) => `${f}?${createHash('md5').update(readFileSync('dist/' + f)).digest('hex').slice(0, 8)}`, js = mark('app.js'), css = mark('style.css');
for (const f of readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'))) writeFileSync('dist/' + f, readFileSync('dist/' + f, 'utf8').replace(/app\.js(?=")/, js).replace(/style\.css(?=")/, css));
