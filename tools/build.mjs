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
const mark = (f) => `${f}?${createHash('md5').update(readFileSync('dist/' + f)).digest('hex').slice(0, 8)}`, js = mark('app.js');
// 글꼴에도 지문을 붙여 오래 들고 있게 하고, 첫 쪽에는 모양을 바로 넣어 로딩 화면이 한 박자 먼저 뜨게 한다
writeFileSync('dist/style.css', readFileSync('dist/style.css', 'utf8').replace(/url\((thin|font)\.woff2\)/g, (_, f) => `url(${mark(f + '.woff2')})`));
const css = mark('style.css'); writeFileSync('dist/index.html', readFileSync('dist/index.html', 'utf8').replace('<link rel="stylesheet" href="style.css">', () => `<style>${readFileSync('dist/style.css', 'utf8')}</style>`));
for (const f of readdirSync('dist', { recursive: true }).filter((f) => f.endsWith('.html'))) writeFileSync('dist/' + f, readFileSync('dist/' + f, 'utf8').replace(/app\.js(?=")/, js).replace(/style\.css(?=")/, css));
