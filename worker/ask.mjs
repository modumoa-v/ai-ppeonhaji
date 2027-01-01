// GET /ask?q=질문&w=이름 → 그 이름을 AI 몇 곳이 말했는지. 적은 이름은 어디에도 남기지 않는다.
// 답은 GenRank API에서 받아 D1에 저장해 둔 것을 쓴다. 하루에 한 번 새 주가 나왔는지 보고, 나왔으면 그 질문의 답을 다시 받는다.
import { genrank } from '../api/genrank.mjs';
import { norm, slim, tell } from '../api/said.mjs';
const DAY = 864e5, MOST = 60, json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json;charset=utf-8', 'cache-control': status === 200 ? 'public, max-age=3600' : 'no-store' } });
const get = (db, slug) => db.prepare('SELECT week, at, body FROM answers WHERE slug = ?').bind(slug).first();
const put = (db, slug, week, body) => db.prepare('INSERT OR REPLACE INTO answers (slug, week, at, body) VALUES (?, ?, ?, ?)').bind(slug, week, Date.now(), body).run();
// 하루에 MOST번까지만 부른다. 오늘 몇 번 불렀는지 '#' 줄에 적는다
async function room(db) { const day = new Date().toISOString().slice(0, 10), was = await get(db, '#'), n = was?.week === day ? +was.body : 0; if (n >= MOST) return false; await put(db, '#', day, String(n + 1)); return true; }
export async function refresh(env, slug, row) {
  const api = genrank(env.GENRANK_API_KEY, 3), HOUR = 36e5; let top = await get(env.DB, '*');
  // 부르기 전에 시각부터 적는다. API가 안 될 때 물어볼 때마다 다시 부르지 않게
  if (!top || Date.now() - top.at > DAY) { if (!await room(env.DB)) return; await put(env.DB, '*', top?.week ?? row.week, ''); const week = await api.latestWeek(); if (!week) return; await put(env.DB, '*', week, ''); top = { week }; }
  if (row.week >= top.week || Date.now() - row.at < HOUR || !await room(env.DB)) return; await put(env.DB, slug, row.week, row.body);
  const body = await api.results(slug, top.week), rows = slim(body); if (rows.length > 3) await put(env.DB, slug, top.week, JSON.stringify(rows));
}
export async function ask(req, env, ctx) {
  const p = new URL(req.url).searchParams, slug = p.get('q') ?? '', word = (p.get('w') ?? '').trim();
  if (req.method !== 'GET' || !/^[a-z0-9-]{3,80}$/.test(slug) || norm(word).length < 1 || word.length > 30) return json({ error: '이름을 하나 적어 주세요' }, 400);
  let row, top; try { [row, top] = await Promise.all([get(env.DB, slug), get(env.DB, '*')]); } catch { return json({ error: '지금은 답을 못 꺼냈어요' }, 503); }
  if (!row) return json({ error: '이번 주에 없는 질문이에요' }, 404);
  if (env.GENRANK_API_KEY) ctx.waitUntil(refresh(env, slug, row).catch(() => {}));
  const got = tell(JSON.parse(row.body), word); return got ? json({ week: row.week, ...(top?.week > row.week && { late: top.week }), ...got }) : json({ error: '이름을 조금 더 길게 적어 주세요' }, 400);
}
