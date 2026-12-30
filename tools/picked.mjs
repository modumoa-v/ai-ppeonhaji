// 솔이 고른 번호 → 질문 목록(raw/want.json). node tools/picked.mjs 폴더
import fs from 'node:fs';
const D = process.argv[2], pool = JSON.parse(fs.readFileSync(D + '/pool.json')), out = [];
for (const i of [0, 1, 2]) for (const n of fs.readFileSync(`${D}/picked${i}.md`, 'utf8').match(/\d+/g) ?? []) if (pool[n]) out.push({ slug: pool[n].slug, text: pool[n].text, chunk: i });
fs.writeFileSync('raw/want.json', JSON.stringify(out));
console.log(pool.length, out.length); console.log(out.map((x) => x.text).join('\n'));
