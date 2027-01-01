// AI가 실제로 한 답에서 그 이름을 권하는 짧은 한 문장을 고른다. 꾸밈표만 걷어 내고 글자는 안 고친다
// 억지로 채우지 않는다: 짧고, 혼자 읽어도 말이 되고, 그 이름을 정말 권하는 문장이 없으면 비워 둔다
import fs from 'node:fs';
const KEY = ['openai/', 'anthropic/', 'google/', 'serpapi/google-ai-overview', 'serpapi/naver-ai-overview', 'serpapi/naver-ai-mode'];
// 읽어 보고 뺀 문장(mute)과, 기준에는 조금 벗어나도 좋아서 넣은 문장(keep). 새 주에는 그 주 답에서 기준대로 다시 고른다
const { mute, keep } = JSON.parse(fs.readFileSync('data/quote.json')), MUTE = new Set(mute), KEEP = new Set(keep);
const plain = (t) => t.replace(/```[\s\S]*?```/g, '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s*(\[\d+\]|【[^】]*】)/g, '').replace(/\*\*|__|`/g, '').replace(/^[\s>#*•\-]+/gm, '').replace(/^\d+[.)]\s*/gm, '');
const LIKE = /추천|좋|무난|꼽|최고|잘 맞|인기|대표|단연|고르라면|고른다면|제일|가장|먼저|유명|사랑|국민|1순위|빼놓/, TOP = /하나만|하나 꼽|단연|가장 무난|제일|가장 먼저|1순위|대명사/;
const SOUR = /아쉽|단점|비싸|보다|대안|하지만|않|없|못|주의|겹치|다만|반면|비교|확인|아니|논란|부담|만약|최근|기준|이 중|위에|아래|앞서|말씀|질문|알려주|알려 주|원하시면|드릴|소개되|평가합|자료는|위험|적었|적어요|싶은지|골라|고려|검토|참고|살펴|[?？→]/;
const START = /^(그|이|또|특히|하지만|다만|반면|따라서|그래서|즉|참고|예를|결론|요약|한편|물론|여기|해당|둘|셋|모두|각각|정리|개인적|제 )/;
export function quote(responses, names) {
  const got = [], has = (s) => names.find((n) => s.includes(n));
  for (const a of responses) {
    const who = KEY.findIndex((k) => a.model_id.startsWith(k)); if (who < 0) continue;
    for (const raw of plain(a.response_text ?? '').split(/\n+|(?<=[.!?])\s+/)) {
      const s = raw.replace(/\s+/g, ' ').trim(), n = has(s); if (!n || MUTE.has(s)) continue; if (KEEP.has(s)) { got.push([who, s, -9]); continue; } if (s.length < 12 || s.length > 40) continue;
      if (!/(요|다|죠)[.!]?$/.test(s) || /[()|:;"“”\[\]/]|\d{3}|%/.test(s) || !LIKE.test(s) || SOUR.test(s) || START.test(s)) continue;
      got.push([who, s, (TOP.test(s) ? 0 : 8) + (s.match(/,| 와 |과 |나 /g)?.length ?? 0) * 5 + Math.abs(s.length - 24) * .25]);
    }
  }
  return got.sort((x, y) => x[2] - y[2])[0]?.slice(0, 2);
}
