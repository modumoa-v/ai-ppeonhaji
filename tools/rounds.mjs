// AI가 만든 문제 후보(폴더/out*.md) → data/rounds.json. 실제 답에 없는 이름이 섞인 문제는 버린다. node tools/rounds.mjs 폴더
import fs from 'node:fs';
import { AI } from '../src/places.mjs';
import { DROP, FIX, HARD, NAME } from './hand.mjs';
const D = process.argv[2], T = new Map(JSON.parse(fs.readFileSync('raw/table.json')).map((r) => [r.slug, r])), out = [], why = {}, no = (k, s) => { (why[k] ??= []).push(s); };
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 1000 + (h % 89000); }, norm = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
const PEOPLE = /가수|아이돌|밴드|배우|유튜버|인물|아티스트|소속사|기획사/;
// 고치기: t, tier, right(앞사람 말과 맞바꿈), b1·b2(다른 질문의 답에서 찾음), name(화면 이름)
const find = (w, slug) => { for (const x of T.values()) if (x.slug !== slug && Object.values(x.by).flat().includes(w)) return x.slug; return null; };
function mend(j, r, f) {
  if (f.t) j.t = f.t; if (f.tier) j.tier = f.tier;
  if (f.right) { const a = Object.keys(j.say).find((k) => j.say[k][0] === f.right), old = j.right; if (a) { j.right = j.say[a]; if (r.by[a]?.includes(old[1])) j.say[a] = old; else delete j.say[a]; } else { const w = Object.values(r.by).flat().find((n) => n === f.right); if (w) j.right = [w, w]; } }
  for (const [k, n] of [['b1', 0], ['b2', 1]]) if (f[k]) { const [v, w] = Array.isArray(f[k]) ? f[k] : [f[k], f[k]]; j.bad[n] = [v, w, find(w, j.slug)]; }
  for (const s of [...Object.values(j.say), j.right, ...j.bad]) s[0] = NAME[s[0]] ?? s[0];
}
const seen = new Set(), ids = new Set();
for (const f of fs.readdirSync(D).filter((f) => /^out\d+\.md$/.test(f)).sort()) for (const line of fs.readFileSync(`${D}/${f}`, 'utf8').split('\n')) {
  if (!line.trim().startsWith('{')) continue;
  let j; try { j = JSON.parse(line.trim().replace(/,$/, '')); } catch { no('글이 깨짐', line.slice(0, 40)); continue; }
  const r = T.get(j.slug); if (!r) { no('없는 질문', j.slug); continue; }
  if (DROP.has(r.q)) { no('손으로 뺌', r.q); continue; } if (seen.has(j.slug)) { no('두 번', r.q); continue; } if (PEOPLE.test(r.q)) { no('사람', r.q); continue; }
  mend(j, r, FIX[r.q] ?? {});
  const say = AI.map((a) => { const s = j.say[a]; return s && r.by[a]?.includes(s[1]) ? s[0] : null; }), raw = new Set(Object.values(j.say).map((s) => s[1])), all = Object.values(r.by).flat();
  if (say.filter(Boolean).length < 4) { no('네 곳 못 채움', r.q); continue; }
  if (new Set(say.filter(Boolean).map(norm)).size !== say.filter(Boolean).length) { no('같은 말 겹침', r.q); continue; }
  if (!all.includes(j.right[1]) || raw.has(j.right[1]) || say.some((s) => s && norm(s) === norm(j.right[0]))) { no('맞는 말이 이상함', r.q + ' ' + j.right[0]); continue; }
  const badOk = j.bad.length === 2 && j.bad.every(([v, w, s]) => T.get(s) && s !== j.slug && Object.values(T.get(s).by).flat().includes(w) && !all.some((a) => norm(a) === norm(w)));
  if (!badOk) { no('틀린 말이 이상함', r.q + ' ' + j.bad.map((b) => b[0])); continue; }
  if ([...say.filter(Boolean), j.right[0], ...j.bad.map((b) => b[0])].some((s) => s.length > 12)) { no('이름이 김', r.q); continue; }
  if ([...Object.values(j.say), j.right, ...j.bad].some((s) => / 대신 /.test(s[0]))) { no('지어낸 말', r.q); continue; }
  let id = hash(j.slug); while (ids.has(id)) id++; ids.add(id); seen.add(j.slug);
  out.push({ id, tier: HARD.includes(r.q) ? 3 : j.tier, slug: j.slug, q: r.q, t: j.t, week: r.week, say, pick: [j.right[0], j.bad[0][0], j.bad[1][0]], n: AI.filter((a) => r.by[a]?.includes(j.right[1])).length, of: Object.keys(r.by).length });
}
out.sort((a, b) => a.id - b.id);
fs.writeFileSync('data/rounds.json', '{"week":"2026-12-27","rounds":[\n' + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]}\n');
console.log('문제', out.length, '쉬움/가운데/어려움', [1, 2, 3].map((t) => out.filter((r) => r.tier === t).length).join('/'));
for (const k in why) console.log(k, why[k].length, why[k].slice(0, 6).join(' | '));
const c = {}; for (const r of out) for (const p of r.pick.slice(1)) c[p] = (c[p] ?? 0) + 1; console.log('자주 나온 틀린 말', Object.entries(c).filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]).map((x) => x.join('')).join(' '));
