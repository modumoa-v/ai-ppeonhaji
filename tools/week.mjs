// 새 주가 끝났으면 우리 얘기 150개의 답을 raw/latest 에 받는다. 하루 몫이 모자라면 다음 날 이어서 받는다.
// GENRANK_API_KEY=… node tools/week.mjs [최대 횟수=90]
import fs from 'node:fs';
import { TALK } from '../data/all.mjs';
const key = process.env.GENRANK_API_KEY, MAX = +(process.argv[2] ?? 90), BASE = 'https://www.genrank.com/api/v2';
if (!key) { console.log('GENRANK_API_KEY 가 없어 받지 않습니다.'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let calls = 0, gap = 6100;
async function get(path, query = {}) {
  for (let turn = 0; turn < 4; turn++) {
    if (calls >= MAX) throw Error(`정한 ${MAX}번을 다 불렀습니다. 내일 이어서 받습니다`);
    if (calls++) await sleep(gap);
    let r; try { r = await fetch(`${BASE}${path}?${new URLSearchParams({ language: 'ko', ...query })}`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) }); } catch { await sleep(2000 * 2 ** turn); continue; }
    const limit = +r.headers.get('x-ratelimit-limit'); if (limit) gap = Math.ceil(60000 / Math.min(limit, 30)) + 50;
    const body = await r.json().catch(() => null);
    if (r.ok && body) return body;
    if (r.status === 401 || r.status === 403) throw Error(`키를 확인해 주세요(${r.status})`);
    if (r.status === 404) return null;
    if (r.status === 429 && body?.code === 'QUOTA_EXCEEDED') throw Error('오늘 몫을 다 썼습니다. 내일 이어서 받습니다');
    await sleep(Math.min(+r.headers.get('retry-after') || 3 * 2 ** turn, 120) * 1000);
  }
  return null;
}
const read = (f) => { try { return JSON.parse(fs.readFileSync(f)); } catch { return null; } };
const slugs = read('data/slugs.json'); let got = 0;
fs.mkdirSync('raw/latest', { recursive: true });
try {
  const runs = (await get('/runs', { weeks: 4 }))?.runs ?? [];
  const week = runs.filter((r) => r.status === 'completed' && r.scope === 'national' && (r.language ?? 'ko') === 'ko').map((r) => r.week_start).sort().at(-1);
  if (!week) throw Error('끝난 주를 못 찾았습니다');
  console.log('가장 새 주', week);
  for (const [q] of TALK) {
    const f = `raw/latest/${slugs[q]}.json`; if ((read(f)?.week_start ?? '') >= week) continue;
    const body = await get(`/questions/${slugs[q]}/results`, { week }); if (body?.responses?.length) { fs.writeFileSync(f, JSON.stringify(body)); got++; }
  }
} catch (e) { console.log('멈춤:', String(e.message).replaceAll(key, '(키)')); }
console.log('새로 받음', got, '/ 부른 횟수', calls);
