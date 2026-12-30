// 대사(폴더의 *.md, JSON 줄)를 문제에 붙인다. node tools/talk.mjs ../research/mot-talk
import fs from 'node:fs';
const { LINE } = await import('./hand.mjs'); const F = 'data/rounds.json', d = JSON.parse(fs.readFileSync(F)), T = new Map(), bad = [];
for (const f of fs.readdirSync(process.argv[2]).filter((f) => f.endsWith('.md'))) for (const l of fs.readFileSync(`${process.argv[2]}/${f}`, 'utf8').split('\n')) if (l.startsWith('{')) { try { const j = JSON.parse(l); T.set(j.id, j); } catch { bad.push('깨진 줄 ' + l.slice(0, 60)); } }
const ORDER = [2, 3, 1, 4, 0, 5];
for (const r of d.rounds) {
  const j = T.get(r.id), no = (w) => bad.push(`${r.id} ${w}`); if (!j) { no('대사 없음 ' + r.q); continue; }
  const o = LINE[r.id] ?? {}; r.lines = { ...j.lines, ...o.lines }; r.me = o.me ?? j.me; r.ok = o.ok ?? j.ok; r.no = o.no ?? j.no;
  // 하는 사람이 누구든 맞는 말로
  const any = (x) => x.replace(/전 ?남친/g, "전 애인").replaceAll("언니", "동생").replaceAll("아내랑", "가족이랑").replaceAll("모자 사이", "가족 사이").replaceAll("모녀가", "가족이"); r.me = r.me.map(any); r.ok = any(r.ok); r.no = r.no.map(any);
  for (const s of ORDER) { if (!!r.say[s] !== !!r.lines[s]) no(`${s}번 자리 안 맞음`); else if (r.say[s] && !r.lines[s].includes(r.say[s])) no(`이름 없음 ${r.say[s]} / ${r.lines[s]}`); if ((r.lines[s] ?? '').length > 25) no('긴 말 ' + r.lines[s]); }
  if (r.me?.length !== 3 || r.no?.length !== 2) no('개수'); r.me.forEach((m, k) => { if (!m.includes(r.pick[k])) no(`내 말에 이름 없음 ${r.pick[k]} / ${m}`); if (m.length > 27) no('긴 대답 ' + m); });
  if (r.ok.length > 34 || r.no.some((x) => x.length > 38)) no('긴 되물음');
  // 질문에 든 낱말이 앞사람 말에 새는지
  const w = r.q.replace(/[^가-힣a-zA-Z ]/g, '').split(' ').map((x) => x.replace(/(은|는|이|가|을|를|에|에서|으로|로|랑|이랑|하기|한|할|중에)$/, '')).filter((x) => x.length > 1 && !/추천|좋은|알려|순위|어디|뭐|있어|인기|요즘|사람|많이|가장|제일|맛있|싶|만한|최고|보기|진짜|재밌|같이/.test(x));
  for (const x of [...Object.entries(r.lines).map(([s, l]) => l.replace(r.say[s], '')), r.me[0].replace(r.pick[0], '')]) for (const y of w) if (x.includes(y)) no(`샌다 [${y}] ${x}`);
}
fs.writeFileSync(F, JSON.stringify(d).replaceAll('{"id"', '\n{"id"')); console.log('대사', T.size, '문제', d.rounds.length); console.log(bad.join('\n'));
