// 사람이 적은 이름을 AI 여섯의 실제 답에서 찾는다. GenRank API 응답(results)의 responses만 쓴다
import alias from '../data/alias.json' with { type: 'json' };
const WHO = ['openai/', 'anthropic/', 'google/', 'serpapi/google-ai-overview', 'serpapi/naver-ai-overview', 'serpapi/naver-ai-mode'];
export const norm = (s) => String(s).toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
const plain = (t) => t.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s*(\[\d+\]|【[^】]*】)/g, '').replace(/\*\*|__|`/g, '').replace(/^[\s>#*•\-]+/gm, '').replace(/^\d+[.)]\s*/gm, '');
// 저장할 만큼만 줄인다: [AI 번호, 답 본문, 그 답이 꼽은 이름들]
export const slim = (body) => (body?.responses ?? []).map((r) => [WHO.findIndex((w) => r.model_id.startsWith(w)), plain(r.response_text ?? ''), (r.entities ?? []).filter((e) => e.role === 'answer').sort((a, b) => a.rank - b.rank).map((e) => e.name)]).filter(([ai]) => ai >= 0);
const NICK = new Map(Object.values(alias).flatMap(([name, ...raw]) => raw.map((x) => [norm(x), name]))), show = (n) => NICK.get(norm(n)) ?? n.replace(/\s*\(.*?\)/g, '');
// 이름마다 몇 곳이 꼽았나
export const count = (rows) => { const m = new Map(); for (const [, , names] of rows) for (const n of new Set(names.map(show))) m.set(n, (m.get(n) ?? 0) + 1); return m; };
export function tell(rows, word) {
  const ws = [word, ...(alias[norm(word)] ?? []).slice(1)].map(norm).filter((x) => x.length > 1), has = (s) => ws.some((w) => s.includes(w)), who = rows.filter(([, text, names]) => has(norm(text + ' ' + names.join(' ')))).map(([ai]) => ai); if (!ws.length) { // 한 글자는 꼽은 이름과 똑같을 때만 센다
    const one = rows.filter(([, , names]) => names.some((n) => [norm(n), norm(show(n))].includes(norm(word)))).map(([ai]) => ai); return one.length ? { n: one.length, who: one, line: null, top: [...count(rows)].filter(([n]) => norm(n) !== norm(word)).sort((a, b) => b[1] - a[1]).slice(0, 3) } : null; }
  let line = null;
  for (const [ai, text] of rows) for (const s of text.split(/\n+|(?<=[.!?])\s+/).map((x) => x.replace(/\s+/g, ' ').trim())) if (has(norm(s)) && s.length >= 12 && s.length <= 70 && /[요다죠][.!]?$/.test(s) && !/[|#]/.test(s) && (!line || s.length < line[1].length)) line = [ai, s];
  // 답이 꼽은 이름인지 가린다. '커피'처럼 여러 이름의 꼬리이기만 한 말은 이름이 아니고(part), 본문에만 있으면 스쳐 말한 것이다(pass)
  const all = [...new Set(rows.flatMap(([, , names]) => names.flatMap((n) => [norm(n), norm(show(n))])))], front = all.some((n) => ws.some((w) => n.startsWith(w) || w.startsWith(n))), tail = new Set(all.filter(has)).size, loose = front || tail === 1 ? undefined : tail > 1 ? 'part' : who.length ? 'pass' : undefined;
  return { n: who.length, who, ...(loose && { loose }), line, top: [...count(rows)].filter(([n]) => norm(n) !== norm(word) && !has(norm(n)) && !ws.some((w) => w.includes(norm(n)))).sort((a, b) => b[1] - a[1]).slice(0, 3) };
}
