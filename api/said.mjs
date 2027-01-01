// 사람이 적은 이름을 AI 여섯의 실제 답에서 찾는다. GenRank API 응답(results)의 responses만 쓴다
import alias from '../data/alias.json' with { type: 'json' };
const WHO = ['openai/', 'anthropic/', 'google/', 'serpapi/google-ai-overview', 'serpapi/naver-ai-overview', 'serpapi/naver-ai-mode'];
export const norm = (s) => String(s).toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
const plain = (t) => t.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s*(\[\d+\]|【[^】]*】)/g, '').replace(/\*\*|__|`/g, '').replace(/^[\s>#*•\-]+/gm, '').replace(/^\d+[.)]\s*/gm, '');
// 저장할 만큼만 줄인다: [AI 번호, 답 본문, 그 답이 꼽은 이름들]
export const slim = (body) => (body?.responses ?? []).map((r) => [WHO.findIndex((w) => r.model_id.startsWith(w)), plain(r.response_text ?? ''), (r.entities ?? []).filter((e) => e.role === 'answer').sort((a, b) => a.rank - b.rank).map((e) => e.name)]).filter(([ai]) => ai >= 0);
const NICK = new Map(Object.values(alias).flatMap(([name, ...raw]) => raw.map((x) => [norm(x), name]))), show = (n) => NICK.get(norm(n)) ?? n.replace(/\s*\(.*?\)/g, '');
export function tell(rows, word) {
  const ws = [word, ...(alias[norm(word)] ?? []).slice(1)].map(norm).filter((x) => x.length > 1), has = (s) => ws.some((w) => s.includes(w)), who = rows.filter(([, text, names]) => has(norm(text + ' ' + names.join(' ')))).map(([ai]) => ai), many = new Map(); if (!ws.length) return null;
  for (const [, , names] of rows) for (const n of new Set(names.map(show))) many.set(n, (many.get(n) ?? 0) + 1);
  let line = null;
  for (const [ai, text] of rows) for (const s of text.split(/\n+|(?<=[.!?])\s+/).map((x) => x.replace(/\s+/g, ' ').trim())) if (has(norm(s)) && s.length >= 12 && s.length <= 70 && /[요다죠][.!]?$/.test(s) && !/[|#]/.test(s) && (!line || s.length < line[1].length)) line = [ai, s];
  return { n: who.length, who, line, top: [...many].filter(([n]) => norm(n) !== norm(word) && !has(norm(n)) && !ws.some((w) => w.includes(norm(n)))).sort((a, b) => b[1] - a[1]).slice(0, 3) };
}
