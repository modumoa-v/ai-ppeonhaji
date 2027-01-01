// raw/latest 의 답을 D1에 넣을 SQL로 바꾼다. node tools/store.mjs → raw/answers.sql, 그다음 npx wrangler d1 execute mot-pick --remote --file raw/answers.sql
import fs from 'node:fs';
import { slim } from '../api/said.mjs';
const { week, rounds } = JSON.parse(fs.readFileSync('data/rounds.json')), q = (s) => `'${s.replaceAll("'", "''")}'`, now = Date.now();
const rows = rounds.map((r) => { const d = JSON.parse(fs.readFileSync(`raw/latest/${r.slug}.json`)); return [r.slug, d.week_start, JSON.stringify(slim(d))]; });
fs.writeFileSync('raw/answers.sql', fs.readFileSync('worker/tables.sql', 'utf8') + rows.map(([s, w, b]) => `INSERT OR REPLACE INTO answers (slug, week, at, body) VALUES (${q(s)}, ${q(w)}, ${now}, ${q(b)});`).join('\n') + `\nINSERT OR REPLACE INTO answers (slug, week, at, body) VALUES ('*', ${q(week)}, ${now}, '');\n`);
console.log('질문', rows.length, '가장 긴 줄', Math.max(...rows.map((r) => Buffer.byteLength(r[2]))), '바이트');
