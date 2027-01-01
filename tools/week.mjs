// 새 주가 끝났으면 우리 얘기 전부의 답을 raw/latest 에 받는다. 하루 몫이 모자라면 다음 날 이어서 받는다.
// GENRANK_API_KEY=… node tools/week.mjs [최대 횟수=90]
import fs from 'node:fs';
import { TALK } from '../data/all.mjs';
import { genrank } from '../api/genrank.mjs';
const key = process.env.GENRANK_API_KEY;
if (!key) { console.log('GENRANK_API_KEY 가 없어 받지 않습니다.'); process.exit(0); }
const api = genrank(key, +(process.argv[2] ?? 90)), read = (f) => { try { return JSON.parse(fs.readFileSync(f)); } catch { return null; } };
const slugs = read('data/slugs.json'); let got = 0;
fs.mkdirSync('raw/latest', { recursive: true });
try {
  const week = await api.latestWeek(); if (!week) throw Error('끝난 주를 못 찾았습니다');
  console.log('가장 새 주', week);
  for (const [q] of TALK) {
    const f = `raw/latest/${slugs[q]}.json`; if ((read(f)?.week_start ?? '') >= week) continue;
    const body = await api.results(slugs[q], week); if (body?.responses?.length) { fs.writeFileSync(f, JSON.stringify(body)); got++; }
  }
} catch (e) { console.log('멈춤:', String(e.message).replaceAll(key, '(키)')); }
console.log('새로 받음', got, '/ 부른 횟수', api.calls());
