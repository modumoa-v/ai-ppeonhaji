// 첫 화면 아래 칸. 만들 때 HTML로 넣어 두고(tools/pages.mjs), 브라우저에서는 오늘 것 하나와 찾기만 바꾼다
import { AI } from './places.mjs';
const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), MANY = ['아무도 안', '하나만', '둘이', '셋이', '넷이', '다섯이', '여섯이 다'];
// 여섯이 다 같은 말을 했고, 실제 답 한 줄도 있는 얘기. 날마다 하나씩 돌아가며 나온다
export const sure = (R) => R.filter((r) => r.n[0] === 6 && r.say[r.pick[0]]);
export const today = (R, now = Date.now()) => { const s = sure(R); return s[Math.floor((now + 9 * 36e5) / 864e5) * 7 % s.length]; };
export const card = (r, week, label) => { const good = r.pick[0], say = r.say[good]; return `<article>${label ? `<i>${label}</i>` : ''}<h3>${h(r.q)}</h3><p class="six"><b>${h(good)}</b> ${MANY[r.n[0]]} 말했다</p><p class="none"><b>${h(r.pick[3])}</b> 아무도 안 말했다</p>${say ? `<blockquote>“${h(say[1])}” <cite>${AI[say[0]]}</cite></blockquote>` : ''}<p class="to"><a class="go" href="?r=${r.id}">이 얘기로 한 판</a><a href="q/${r.slug}/">AI들 답 보기</a></p><p class="src">출처: <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank.com</a>, ${week.replaceAll('-', '.')} 주</p></article>`; };
export const row = (r) => `<li><a href="q/${r.slug}/" data-q="${r.slug}">${h(r.q)}</a></li>`;
export const find = (R, word) => { const w = word.replace(/\s/g, ''); return w ? R.filter((r) => [r.q, r.t, ...r.pick].some((x) => x.replace(/\s/g, '').includes(w))) : []; };
export const src = (r, week) => `<p class="src">출처: <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank.com</a>, ${week.replaceAll('-', '.')} 주</p>`, ro = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
// 내가 적은 이름을 AI 여섯의 실제 답에서 찾은 결과(worker/ask.mjs). got.old면 서버 대신 들고 있던 이름으로만 본 것
export const verdict = (r, word, got) => { const many = got.n > 2 ? 2 : got.n ? 1 : 0, w = h(word);
  const go = (x, label) => `<p class="to"><a class="go" href="https://search.naver.com/search.naver?query=${encodeURIComponent(x)}" target="_blank" rel="noopener">${label}</a></p>`, rest = `<p class="to"><a href="?r=${r.id}">이 얘기로 한 판</a><a href="q/${r.slug}/">AI들 답 다 보기</a></p><p class="to"><a href="#find" class="other">다른 질문 고르기</a></p>`, top = (t) => got.top.length ? `<p class="top">${t}: ${got.top.map(([n, c]) => `<span><b>${h(n)}</b> ${c}곳</span>`).join(', ')}</p>` : '';
  if (got.loose === 'part') return `<p class="big">그게 이름이야?</p><p><b>${w}</b> 말고, 이름을 하나만 콕 집어서 말해 보세요.</p>${top('이를테면')}`;
  if (got.loose === 'pass') return `<p class="big">좀 수상한데……</p><p><b>${w}</b>${ro(word) ? '을' : '를'} 추천한 AI는 없다. <u>${MANY[got.n]} 스쳐 말했다</u></p>${top('AI들이 추천한 말')}${go(word, `${w.length > 8 ? '이 이름' : w} 찾아보기`)}${rest}`;
  return `<p class="big">${['너, 인간이지?', '좀 수상한데……', '너도 AI구나'][many]}</p><p><b>${w}</b>${ro(word) ? '은' : '는'} AI ${got.n > 5 ? '<u>여섯이 다 말했다</u>' : `여섯 가운데 <u>${MANY[got.n]} 말했다</u>`}${got.n && got.n < 6 ? `<small>${got.who.map((a) => AI[a]).join(', ')}</small>` : ''}</p>${got.line ? `<blockquote>“${h(got.line[1])}” <cite>${AI[got.line[0]]}</cite></blockquote>` : ''}${top(got.n ? '다른 답' : 'AI들이 한 말')}${got.n && r.pick[3] !== word ? `<p class="top">AI가 안 꺼낸 이름: <b>${h(r.pick[3])}</b></p>` : ''}${got.old ? '<p class="top">지금 답을 못 꺼내서, 받아 둔 이름으로만 봤어요.</p>' : ''}${go(word, `${got.n ? '' : 'AI는 안 꺼낸 '}${w.length > 8 ? '이 이름' : w} 찾아보기`)}${rest}`; };
// 서버가 안 될 때: 화면 자료에 든 이름이면 그 수를 쓴다. 모르는 이름이면 null
export const local = (r, word) => { const n = (s) => s.toLowerCase().replace(/[^가-힣a-z0-9]/g, ''), w = n(word), l = r.lines.find((x) => n(x[1]) === w), k = r.pick.findIndex((x) => n(x) === w), c = l ? l[3] : k >= 0 ? r.n[k] : -1;
  return c < 0 ? null : { n: c, who: [...(l ? l[5] : r.h[k] ?? '')].map(Number), line: r.say[l?.[1] ?? r.pick[k]] ?? null, top: [[r.pick[0], r.n[0]]].filter(([x]) => n(x) !== w), old: true }; };
export const question = (r, week, label = '오늘의 질문') => `<i>${label}</i><p class="q">${h(r.q)}</p><form id="ask" action="q/${r.slug}/"><input name="w" maxlength="30" placeholder="떠오르는 이름 하나" aria-label="떠오르는 이름 하나" autocomplete="off"><button>말하기</button></form><div id="told" aria-live="polite"></div>${src(r, week)}`;
const KEEP = ['cafes-transactional-general', 'anime-newcomers-ko', 'dog-breeds-families-ko'], SHOW = ['web-browsers-ko', 'restaurant-brands-best-general-3', 'travel-countries-best-general-4', 'ecommerce-best-general-2', 'food-instant-best-spicy-ramen', 'cities-best-general'];
export function more({ week, rounds: R, topics = [] }) {
  const pick = (list, n) => [...list.map((s) => R.find((r) => r.slug === s)), ...sure(R)].filter((r, i, a) => r && a.indexOf(r) === i).slice(0, n), three = pick(KEEP, 3);
  return `<section id="more">
  <h2>당신이라면 뭐라고 할래요?</h2>
  <p class="lead">커피 한 잔 고르려고 AI한테 물어보기 전에 먼저 말해 보세요. AI 여섯의 실제 답을 뒤져서 몇이 같은 말을 했는지 알려 줘요. 질문은 날마다 바뀌어요.</p>
  <div class="you">${question(three[0], week)}</div>
  <h2>다른 질문 찾기</h2>
  <form id="find" role="search"><input type="search" name="w" placeholder="커피, 강아지, 여행" aria-label="궁금한 것 찾기" autocomplete="off"><button>찾기</button></form>
  <ul id="found" aria-live="polite">${pick(SHOW, 6).map(row).join('')}</ul>
  <p class="all"><a href="q/">얘기 ${R.length}개 다 보기</a></p>
  <p class="topics">${topics.map(([k, t]) => `<a href="t/${k}/">${t}</a>`).join('')}</p>
  <h2>사람은 다 아는데 AI는 안 꺼낸 이름</h2>
  <div class="cards">${three.map((r) => card(r, week)).join('')}</div>
  <p class="src">AI가 할 법한 말을 골라 일곱 번 버티면 이기는 게임이다. 대사는 지어냈고, 이름은 AI들의 실제 답이다. GenRank는 같은 질문을 매주 다시 잰다. 여기 답은 ${week.replaceAll('-', '.')} 주 것이다. 많이 말했다고 더 좋다는 뜻은 아니다. 출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a></p>
</section>`;
}
