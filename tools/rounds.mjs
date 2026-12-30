// data/talk.mjs(사람이 쓴 대사) + raw/table.json(AI가 실제로 한 답) → data/rounds.json. node tools/rounds.mjs
const TALK = [...ONE.map((t, i) => [...t, HUMAN[i]]), ...TWO.map((t) => { const [name, line, more] = t[7].split('|'); return [...t.slice(0, 7), { name, line, more: more.split(' ').filter(Boolean) }]; })];
// 난이도: 주제를 숨기고 다른 AI 둘에게 세 번씩 풀려 봤다. 두 번 넘게 속은 얘기는 2, 한 번 속은 얘기는 1
// 네 사람 말에 나온 이름은 그 자리 AI가 정말로 답한 이름이어야 한다. 내 말 셋은 몇 곳이 말했는지로 의심이 갈린다
import fs from 'node:fs';
import ONE from '../data/talk.mjs';
import TWO from '../data/talk2.mjs';
import HUMAN from '../data/human.mjs';
import { AI } from '../src/places.mjs';
const LV = { 2: new Set(['사회초년생이 자취할 동네', '키우기 좋은 큰 개', '고장 안 나는 자동차', '제일 맛있는 아이스크림', '숙소 예약하는 앱', '가족이 같이 키울 강아지', '기내식 맛있는 항공사', '재밌는 사극', '어른이 봐도 좋은 애니', '은퇴하고 살 도시', '옛날부터 유명한 웹툰', '볼 만한 뮤지컬', '게임하는 예능', '해외 마라톤 대회', '맛있는 시리얼', '애니 처음 보는 사람한테 권할 것', '빵 맛있는 체인점', '한국 로맨스 영화', '엄마한테 드릴 지갑', '외국 친구랑 쓰는 메신저']), 1: new Set(['한국 공포 영화', '가족이랑 볼 한국 영화', '홍콩 영화', '설레는 로맨스 드라마', '해외에서 한 달 살기 좋은 도시', '온 가족이 볼 애니', '신혼여행 갈 나라', '값 괜찮은 가구', '팬이 제일 많은 야구팀', '돈 안 아까운 구독 앱', 'SF 영화', '바다 갈 때 신을 쪼리', '모자 유명한 브랜드', '일본 드라마 명작', '겨울에 가도 따뜻한 나라', '사무실에 둘 과자', '술술 읽히는 책', '무서운 스릴러 드라마']) };
const T = new Map(JSON.parse(fs.readFileSync('raw/table.json')).map((r) => [r.q, r])), bad = [], out = [];
const FILE = new Map(fs.readdirSync('raw/latest').map((f) => [JSON.parse(fs.readFileSync('raw/latest/' + f)).question?.slug, 'raw/latest/' + f])), norm2 = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
const norm = (s) => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^가-힣a-z0-9]/g, ''), hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 1000 + (h % 89000); };
for (const [i, [q, t, says, mine, ok, meh, no, H]] of TALK.entries()) {
  const r = T.get(q); if (!r) { bad.push('없는 질문 ' + q); continue; }
  const read = (x) => { const [k, line] = x.split('|'), [name, raw = name] = k.split('='); if (!line.includes(name)) bad.push(`말에 이름 없음 ${x}`); if (line.length > 27) bad.push('긴 말 ' + line); const hit = AI.map((a, s) => ((r.by[a] ?? []).some((n) => norm(n) === norm(raw) || (raw !== name && norm(n).startsWith(norm(raw)))) ? s : -1)).filter((s) => s >= 0); return { name, line, hit }; };
  const L = says.map(read), M = mine.map(read);
  // 말한 사람 = 그 이름을 정말 말한 AI. 넷이 서로 다른 자리에 앉게 맞춘다
  let seats; const fit = (k, used) => { if (k === L.length) return (seats = used), true; return [...L[k].hit].sort((a, b) => ((a * 7 + hash(q)) % 6) - ((b * 7 + hash(q)) % 6)).some((s) => !used.includes(s) && fit(k + 1, [...used, s])); };
  if (!fit(0, [])) { bad.push(`자리가 안 맞음 ${q} / ${L.map((l) => l.name + l.hit.length).join(' ')}`); continue; }
  const n = M.map((m) => m.hit.length); if (n[0] < 3 || n[1] < 1 || n[1] > 2 || n[2] !== 0) bad.push(`몇 곳이 말했나 ${q} / ${M.map((m) => m.name + m.hit.length).join(' ')}`);
  // 사람 함정: 답 이름에도, 답변 본문에도 한 번도 없어야 한다
  const d = JSON.parse(fs.readFileSync(FILE.get(r.slug))), all = d.responses.map((x) => norm2((x.response_text ?? '') + ' ' + (x.entities ?? []).map((e) => e.name).join(' ')));
  for (const w of [H.name, ...H.more]) if (all.some((x) => x.includes(norm2(w)))) bad.push(`AI도 말한 이름 ${q} / ${w}`);
  if (!H.line.includes(H.name) || H.line.length > 27) bad.push('사람 함정 말 ' + H.line);
  if (M.some((m) => m.name === H.name) || L.some((l) => l.name === H.name)) bad.push(`겹침 ${q} / ${H.name}`);
  M.push({ ...H, hit: [] }); n.push(0);
  out.push({ id: hash(r.slug), slug: r.slug, q, t, lines: L.map((l, k) => [seats[k], l.name, l.line]), me: M.map((m) => m.line), pick: M.map((m) => m.name), n, re: [ok, meh, no], lv: LV[2].has(t) ? 2 : LV[1].has(t) ? 1 : 0 });
}
if (new Set(out.map((r) => r.id)).size !== out.length) bad.push('번호 겹침');
fs.writeFileSync('data/rounds.json', '{"week":"2026-12-27","rounds":[\n' + out.map((r) => JSON.stringify(r)).join(',\n') + '\n]}\n');
console.log('얘기', out.length, '/', TALK.length); console.log(bad.join('\n'));
