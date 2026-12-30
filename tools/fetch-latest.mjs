// 질문의 가장 새 주 답만 받아 raw/latest/<질문>.json 에 둔다(저장소에는 안 올린다). 받은 것은 다시 안 부른다.
// node --env-file=../app/.env tools/fetch-latest.mjs 목록.json 주 [최대]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Client } from '../../app/tools/genrank/client.ts';
const [, , file, WEEK, max = '170'] = process.argv, key = process.env.GENRANK_API_KEY;
if (!key) { console.log('키가 없습니다.'); process.exit(1); }
const list = JSON.parse(readFileSync(file, 'utf8')).map((x) => x.slug ?? x);
const api = new Client(key, Number(max), { fetch: globalThis.fetch, sleep: (ms) => new Promise((r) => setTimeout(r, ms)), now: () => Date.now(), log: console.log });
mkdirSync('raw/latest', { recursive: true });
let got = 0, none = 0;
try {
  for (const slug of list) {
    const to = `raw/latest/${slug}.json`;
    if (existsSync(to)) continue;
    const a = await api.get(`/questions/${slug}/results`, { week: WEEK });
    if (a.kind === 'ok') { writeFileSync(to, JSON.stringify(a.body)); got++; } else { none++; console.log(a.kind, slug); }
  }
} catch (e) { console.log('멈춤', e.message); }
console.log('받음', got, '없음', none, '부른 횟수', api.calls);
