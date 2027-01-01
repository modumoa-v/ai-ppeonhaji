// 첫 화면 아래 칸. 만들 때 HTML로 넣어 두고(tools/pages.mjs), 브라우저에서는 오늘 것 하나와 찾기만 바꾼다
import { AI } from './places.mjs';
const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), MANY = ['아무도 안', '하나만', '둘이', '셋이', '넷이', '다섯이', '여섯이 다'];
// 여섯이 다 같은 말을 했고, 실제 답 한 줄도 있는 얘기. 날마다 하나씩 돌아가며 나온다
export const sure = (R) => R.filter((r) => r.n[0] === 6 && r.say[r.pick[0]]);
export const today = (R, now = Date.now()) => { const s = sure(R); return s[Math.floor((now + 9 * 36e5) / 864e5) * 7 % s.length]; };
export const card = (r, week, label) => { const good = r.pick[0], say = r.say[good]; return `<article>${label ? `<i>${label}</i>` : ''}<h3>${h(r.q)}</h3><p class="six"><b>${h(good)}</b> ${MANY[r.n[0]]} 말했다</p><p class="none"><b>${h(r.pick[3])}</b> 아무도 안 말했다</p>${say ? `<blockquote>“${h(say[1])}” <cite>${AI[say[0]]}</cite></blockquote>` : ''}<p class="to"><a class="go" href="?r=${r.id}">이 얘기로 한 판</a><a href="q/${r.slug}/">AI들 답 보기</a></p><p class="src">출처: <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank.com</a>, ${week.replaceAll('-', '.')} 주</p></article>`; };
export const row = (r) => `<li><a href="q/${r.slug}/">${h(r.q)}</a></li>`;
export const find = (R, word) => { const w = word.replace(/\s/g, ''); return w ? R.filter((r) => [r.q, r.t, ...r.pick].some((x) => x.replace(/\s/g, '').includes(w))) : []; };
const KEEP = ['cafes-transactional-general', 'anime-newcomers-ko', 'dog-breeds-families-ko'], SHOW = ['web-browsers-ko', 'restaurant-brands-best-general-3', 'travel-countries-best-general-4', 'ecommerce-best-general-2', 'food-instant-best-spicy-ramen', 'cities-best-general'];
export function more({ week, rounds: R }) {
  const pick = (list, n) => [...list.map((s) => R.find((r) => r.slug === s)), ...sure(R)].filter((r, i, a) => r && a.indexOf(r) === i).slice(0, n), three = pick(KEEP, 3);
  return `<section id="more">
  <h2>사람은 다 아는데 AI는 안 꺼낸 이름</h2>
  <p class="lead">AI 여섯에게 똑같이 물어본 답으로 만든 게임이다. AI가 할 법한 말을 골라 일곱 번 버티면 이긴다.</p>
  <div class="cards">${card(three[0], week, '오늘의 뻔한 말')}${card(three[1], week)}${card(three[2], week)}</div>
  <h2>AI한테 물어보기 전에, 뭐라고 할지 먼저 보기</h2>
  <form id="find" role="search"><input type="search" name="w" placeholder="커피, 강아지, 여행" aria-label="궁금한 것 찾기" autocomplete="off"><button>찾기</button></form>
  <ul id="found" aria-live="polite">${pick(SHOW, 6).map(row).join('')}</ul>
  <p class="all"><a href="q/">얘기 ${R.length}개 다 보기</a></p>
  <p class="src">GenRank는 같은 질문을 매주 다시 잰다. 여기 답은 ${week.replaceAll('-', '.')} 주 것이다. 많이 말했다고 더 좋다는 뜻은 아니다. 출처: <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noopener">GenRank.com</a></p>
</section>`;
}
