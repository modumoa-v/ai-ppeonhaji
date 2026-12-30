// raw/latest → raw/table.json: 질문마다 AI별 답 이름. node tools/table.mjs
import fs from 'node:fs';
const AI = [['openai/', 'ChatGPT'], ['anthropic/', 'Claude'], ['google/', 'Gemini'], ['serpapi/google-ai-overview', '구글 AI 개요'], ['serpapi/naver-ai-overview', '네이버 AI 브리핑'], ['serpapi/naver-ai-mode', '네이버 AI탭']];
const out = [];
for (const f of fs.readdirSync('raw/latest')) {
  const d = JSON.parse(fs.readFileSync('raw/latest/' + f)); if (!d.responses) continue;
  const by = {};
  for (const r of d.responses) { const ai = AI.find(([p]) => r.model_id.startsWith(p))?.[1]; if (!ai) continue; const l = (r.entities ?? []).filter((e) => e.role === 'answer').sort((a, b) => a.rank - b.rank).map((e) => e.name); if (l.length) by[ai] = [...new Set(l)]; }
  const names = new Set(Object.values(by).flat());
  if (Object.keys(by).length < 4 || names.size < 5) continue;
  out.push({ slug: d.question.slug, q: d.question.text, week: d.week_start, by });
}
fs.writeFileSync('raw/table.json', JSON.stringify(out)); console.log('쓸 수 있는 질문', out.length);
