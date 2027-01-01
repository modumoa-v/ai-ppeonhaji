// data/talk.mjs(사람이 쓴 대사) + raw/table.json(AI가 실제로 한 답) → data/rounds.json. node tools/rounds.mjs
// 난이도(data/level.json): 얘기를 숨기고 다른 AI 둘에게 풀려 봤다. 한 번이라도 속인 말은 세기 3, 그런 말이 둘 넘는 얘기는 2, 하나면 1
// 네 사람 말에 나온 이름은 그 자리 AI가 정말로 답한 이름이어야 한다. 내 말 셋은 몇 곳이 말했는지로 의심이 갈린다
import fs from 'node:fs';
import { TALK } from '../data/all.mjs';
import { MORE } from '../data/more.mjs';
import { AI } from '../src/places.mjs';
import { quote } from './quote.mjs';
import { count, slim } from '../api/said.mjs';
// 이름은 같은데 다른 것(영화 괴물과 드라마 괴물처럼)은 이름 쪽을 안 만든다
const SAME = new Set(['괴물', '롯데', '코코', '클라우스']);
const LEVEL = JSON.parse(fs.readFileSync('data/level.json'));
// 다른 AI 둘에게 '한국 20~40대가 얼마나 아나'를 물어 절반도 모른다고 한 이름은 안 쓴다
const DIM = new Set(LEVEL.dim), dim = [];
// --주: 새 주 자료로 다시 만들 때. 규칙에 안 맞게 된 얘기는 그 주만 뺀다
const WEEKLY = process.argv.includes('--주'), OLD = JSON.parse(fs.readFileSync('data/rounds.json'));
const T = new Map(JSON.parse(fs.readFileSync('raw/table.json')).map((r) => [r.q, r])), bad = [], out = [];
const FILE = new Map(fs.readdirSync('raw/latest').map((f) => [JSON.parse(fs.readFileSync('raw/latest/' + f)).question?.slug, 'raw/latest/' + f])), norm2 = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^가-힣a-z0-9]/g, ''), hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 1000 + (h % 89000); };
for (const [, [q, t, says, mine, ok, meh, no, HS]] of TALK.entries()) {
  const r = T.get(q), before = bad.length; if (!r) { bad.push('없는 질문 ' + q); continue; }
  const read = (x) => { const [k, line] = x.split('|'), [name, raw = name] = k.split('='); if (!line.includes(name)) bad.push(`말에 이름 없음 ${x}`); if (line.length > 27) bad.push('긴 말 ' + line); const hit = AI.map((a, s) => ((r.by[a] ?? []).some((n) => norm(n) === norm(raw) || raw.split('/').some((x) => norm(n) === norm(x) || (k.includes('=') && norm(n).startsWith(norm(x))))) ? s : -1)).filter((s) => s >= 0); return { name, line, hit, as: [name, ...raw.split('/')] }; };
  let L = says.map(read).filter((l) => !DIM.has(t + '|' + l.name)); const M = mine.map(read);
  if (L.length < 3 || DIM.has(t + '|' + M[0].name)) { dim.push(t); continue; }
  // 말한 사람 = 그 이름을 정말 말한 AI. 넷이 서로 다른 자리에 앉게 맞춘다
  let seats; const fit = (k, used) => { if (k === L.length) return (seats = used), true; return [...L[k].hit].sort((a, b) => ((a * 7 + hash(q)) % 6) - ((b * 7 + hash(q)) % 6)).some((s) => !used.includes(s) && fit(k + 1, [...used, s])); };
  // 넷이 안 맞으면 하나를 빼고 셋으로 앉힌다
  if (!fit(0, []) && L.length > 3) { const all = L; for (let k = 0; k < all.length && !seats; k++) { L = all.filter((_, j) => j !== k); fit(0, []); } }
  if (!seats) { bad.push(`자리가 안 맞음 ${q} / ${L.map((l) => l.name + l.hit.length).join(' ')}`); continue; }
  const n = M.map((m) => m.hit.length); if (n[0] < 3 || n[1] > 1 || n[2] !== 0) bad.push(`몇 곳이 말했나 ${q} / ${M.map((m) => m.name + m.hit.length).join(' ')}`);
  // 사람 함정: 답 이름에도, 답변 본문에도 한 번도 없어야 한다
  const d = JSON.parse(fs.readFileSync(FILE.get(r.slug))), all = d.responses.map((x) => norm2((x.response_text ?? '') + ' ' + (x.entities ?? []).map((e) => e.name).join(' ')));
  // 애매한 말을 아무도 안 꺼낸 이름으로 쓸 때는 답변 본문에도 없어야 한다
  if (!n[1] && all.some((x) => x.includes(norm2(M[1].name)))) bad.push(`본문에 있는 이름 ${q} / ${M[1].name}`);
  const used = [...M, ...L].map((x) => x.name), ok3 = [...HS.map((c) => ({ d: 2, ...c })), ...(MORE[q] ?? []).map(([name, line, d, more = '']) => ({ name, line, d, more: more.split(' ').filter((w) => norm2(w)) }))].filter((c) => !DIM.has(t + '|' + c.name)).filter((c, k, a) => a.findIndex((x) => norm2(x.name) === norm2(c.name)) === k && !used.includes(c.name) && [c.name, ...c.more].every((w) => !all.some((x) => x.includes(norm2(w))))); if (ok3.length < 3) { dim.push(t); continue; } if (!ok3.length) { bad.push(`함정이 없음 ${q} / ${HS.map((c) => c.name)}`); continue; }
  for (const H of ok3) { if (!H.line.includes(H.name) || H.line.length > 27) bad.push('사람 함정 말 ' + H.line); M.push({ ...H, hit: [] }); n.push(0); }
  if (WEEKLY && bad.length > before) continue;
  const was = OLD.rounds.find((o) => o.q === q), prev = !was ? undefined : OLD.week !== r.week ? was.n : was.prev;
  // 맞는 말로 나올 수 있는 이름마다 AI가 실제로 한 말 한 줄(있을 때만)
  const say = Object.fromEntries([M[0], ...L.filter((l) => l.hit.length > 2)].map((x) => [x.name, quote(d.responses, x.as)]).filter(([, v]) => v));
  out.push({ id: hash(r.slug), slug: r.slug, q, t, lines: L.map((l, k) => [seats[k], l.name, l.line, l.hit.length, LEVEL.know[t + '|' + l.name] ?? 3, l.hit.join('')]), h: M.slice(0, 2).map((m) => m.hit.join('')), me: M.map((m) => m.line), pick: M.map((m) => m.name), n, d: M.map((m, k) => (k < 3 ? 0 : LEVEL.d[t + '|' + m.name] ?? m.d)), w: M.map((m) => LEVEL.know[t + '|' + m.name] ?? 3), re: [ok, meh, no], lv: LEVEL.lv[t] ?? 0, say, ...(prev && { prev }) });
}
if (new Set(out.map((r) => r.id)).size !== out.length) bad.push('번호 겹침');
const WEEK = [...T.values()].map((r) => r.week).sort().at(-1), left = TALK.filter(([q]) => T.get(q)?.week !== WEEK).length;
if (WEEKLY && left > 12) { console.log(WEEK, '답이 아직', left, '개 모자랍니다. 화면은 그대로 둡니다.'); process.exit(0); }
if (out.length < 70 || [0, 1, 2].some((v) => out.filter((r) => r.lv === v).length < 8)) { console.log('남은 얘기가 너무 적습니다', out.length, bad.join('\n')); process.exit(1); }
fs.writeFileSync('data/rounds.json', `{"week":"${WEEK}","rounds":[\n` + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]}\n');
// 줄여 부르는 이름(롤=리그 오브 레전드). 적은 이름을 답에서 찾을 때 쓴다(api/said.mjs)
const alias = {}; for (const [, [, , says, mine]] of TALK.entries()) for (const x of [...says, ...mine]) { const [name, raw] = x.split('|')[0].split('='); if (raw) alias[norm2(name)] = [name, ...new Set([...(alias[norm2(name)] ?? []).slice(1), ...raw.split('/')])]; }
fs.writeFileSync('data/alias.json', JSON.stringify(alias, null, 1) + '\n');
// 분류 쪽(/t/)과 이름 쪽(/n/)에 쓸 자료. 이름은 두 질문 넘게, 질문마다 둘 넘는 AI가 꼽은 것만
const at = new Map(), topic = {}; for (const r of out) { const d = JSON.parse(fs.readFileSync(FILE.get(r.slug))); topic[r.slug] = d.question.categories?.[0] ?? ''; for (const [n, c] of count(slim(d))) if (c > 1) at.set(n, [...(at.get(n) ?? []), [r.slug, c]]); }
fs.writeFileSync('data/names.json', JSON.stringify({ topic, names: Object.fromEntries([...at].filter(([n, l]) => l.length > 1 && /[가-힣]/.test(n) && !SAME.has(n)).sort(([a], [b]) => a.localeCompare(b, 'ko'))) }, null, 1).replace(/\[\s+("[^"]+"),\s+(\d)\s+\]/g, '[$1, $2]') + '\n');
console.log('얘기', out.length, '/', TALK.length); console.log(bad.join('\n')); if (dim.length) console.log('아는 이름이 모자라 뺀 얘기', dim.length, dim.join(', '));
