// 질문마다 한 쪽, 모음 한 쪽, 404, 사이트맵을 dist/ 에 쓴다. 자바스크립트 없이도 다 읽힌다
import fs from 'node:fs';
import { AI } from '../src/places.mjs';
import { more } from '../src/more.mjs';
import { TOPICS, topicOf } from './topics.mjs';
const { week, rounds: R } = JSON.parse(fs.readFileSync('data/rounds.json')), day = week.replaceAll('-', '.');
const { topic, names } = JSON.parse(fs.readFileSync('data/names.json')), BY = new Map(R.map((r) => [r.slug, r])), NAMES = Object.entries(names).map(([n, l]) => [n, l.filter(([s]) => BY.has(s))]).filter(([, l]) => l.length > 1), path = (n) => n.replace(/[^가-힣A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GROUP = TOPICS.map(([k, t]) => [k, t, R.filter((r) => topicOf(topic[r.slug])[0] === k)]).filter(([, , l]) => l.length > 2);
export const SITE = process.env.SITE ?? 'https://yong-anchangsal.deck-0513906f.workers.dev/mot/', OPEN = process.env.OPEN === '1';
const h = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NUM = ['없음', '한 곳', '두 곳', '세 곳', '네 곳', '다섯 곳', '여섯 곳'], gen = (r) => `https://www.genrank.com/ko-kr/q/${r.slug}`;
export const head = ({ title, desc, say = desc, path, img }) => `${OPEN ? '' : '<meta name="robots" content="noindex">\n'}<title>${h(title)}</title>
<meta name="description" content="${h(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="AI 하는 말 뻔하지">
<meta property="og:title" content="${h(title)}"><meta property="og:description" content="${h(say)}"><meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}og/${img}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">`;
const page = (up, meta, body) => `<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#04191c">
${meta}
<link rel="stylesheet" href="${up}style.css">
<body class="page">
<a class="logo" href="${up}"><img src="${up}pic/title.webp" alt="AI 하는 말 뻔하지" width="960" height="617"></a>
${body}
`;
const jong = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
const src = (r) => `<p class="src">${day} 주에 AI가 한 답이고, 대사는 지어낸 것. 많이 말했다고 더 좋다는 뜻은 아니다. 출처: <a href="${r ? gen(r) : 'https://www.genrank.com'}">GenRank.com</a></p>`;
const write = (f, s) => { fs.mkdirSync('dist/' + f.split('/').slice(0, -1).join('/'), { recursive: true }); fs.writeFileSync('dist/' + f, s); };
export function pages() {
  R.forEach((r, i) => {
    const [good, odd, , human] = r.pick, next = [1, 2, 3].map((k) => R[(i + k * 31) % R.length]);
    const title = `${r.q} AI는 ${good}, 안 나온 이름은 ${human}`, desc = `${r.q} 물었더니 AI ${NUM[r.n[0]]}이 ${good}${jong(good) ? '을' : '를'} 말했다. ${human}${jong(human) ? '은' : '는'} 어느 AI의 답에도 없었다.`;
    const was = r.prev && r.prev[0] !== r.n[0] ? `<p class="was">지난주에는 ${NUM[r.prev[0]]}</p>` : '';
    write(`q/${r.slug}/index.html`, page('../../', head({ title, desc, path: `q/${r.slug}/`, img: r.slug }), `<script>{const q=new URLSearchParams(location.search);if(q.has('a'))location.replace('../../?r=${r.id}&a='+encodeURIComponent(q.get('a'))+'&p='+encodeURIComponent(q.get('p')||0))}</script>
<main>
<h1>${h(r.q).replace(/ 줘$/, '&nbsp;줘')}</h1>
<ul class="chat">${r.lines.map(([s, name, line], k) => `<li class="${k % 2 ? 'r' : 'l'}"><small>${AI[s]}${jong(AI[s]) ? '이' : '가'} 꼽은 이름, ${h(name)}</small><span>${h(line)}</span></li>`).join('')}</ul>
<div class="pair"><p><small>AI들 사이에서 웃고 넘어가는 말</small><b>${h(good)}</b>AI ${NUM[r.n[0]]}이 말했다</p><p class="hum"><small>꺼내면 들키는 말</small><b>${h(human)}</b>어느 AI의 답에도 없다</p></div>${was}${r.say[good] ? `<blockquote>실제 답 한 줄 “${h(r.say[good][1])}” <cite>${AI[r.say[good][0]]}</cite></blockquote>` : ''}
<a class="yel" href="../../?r=${r.id}">이 자리에 끼어 앉기</a>
<p class="n">${r.n[1] ? `${h(odd)}${jong(odd) ? '은' : '는'} ${NUM[r.n[1]]}만 말했다. ` : ''}<a href="${gen(r)}">GenRank에서 AI별 답 보기</a></p>
<nav>${NAMES.filter(([, l]) => l.some(([s]) => s === r.slug)).slice(0, 3).map(([n]) => `<a href="../../n/${encodeURI(path(n))}/">${h(n)}${jong(n) ? '이' : '가'} 나온 다른 질문</a>`).join('')}<h2>옆자리 얘기</h2>${next.map((x) => `<a href="../${x.slug}/">${h(x.q)}</a>`).join('')}<a href="../../t/${topicOf(topic[r.slug])[0]}/">${topicOf(topic[r.slug])[1]} 모아 보기</a><a href="../">얘기 ${R.length}개 다 보기</a></nav>
${src(r)}
</main>`));
  });
  // 분류마다 한 쪽
  for (const [k, t, l] of GROUP) write(`t/${k}/index.html`, page('../../', head({ title: `${t}, AI가 안 꺼낸 이름 ${l.length}개`, desc: `${l[0].q} ${l[0].pick[0]}${jong(l[0].pick[0]) ? '은' : '는'} AI ${NUM[l[0].n[0]]}이 말했고 ${l[0].pick[3]}${jong(l[0].pick[3]) ? '은' : '는'} 아무도 안 말했다. ${day} 주 ${t} ${l.length}개.`, path: `t/${k}/`, img: l[0].slug }), `<main>
<h1>${t}</h1>
<p class="lead">사람은 아는데 어느 AI도 안 꺼낸 이름. ${day.replace(/ /g, '')}&nbsp;주에 잰 답이다.</p>
<ul class="rows">${l.map((r) => `<li><a href="../../q/${r.slug}/"><small>${h(r.q)}</small><b>${h(r.pick[3])}</b><span>AI들은 ${h(r.pick[0])}</span></a><a class="gen" href="${gen(r)}" aria-label="${h(r.q)} GenRank.com에서 보기, ${day} 주">GenRank</a></li>`).join('')}</ul>
<nav><h2>다른 얘기</h2>${GROUP.filter(([x]) => x !== k).map(([x, t]) => `<a href="../${x}/">${t}</a>`).join('')}</nav>
${src()}
</main>`));
  // 여러 질문에 나온 이름마다 한 쪽
  for (const [n, l] of NAMES) { const top = [...l].sort((a, b) => b[1] - a[1]), [s0, c0] = top[0], e = jong(n) ? '을' : '를';
    write(`n/${path(n)}/index.html`, page('../../', head({ title: `${n}${e} AI는 언제 말할까`, desc: `${BY.get(s0).q} 물으면 AI ${NUM[c0]}이 ${n}${e} 말한다. ${day} 주에 ${n}${jong(n) ? '이' : '가'} 나온 질문 ${l.length}개.`, path: `n/${encodeURI(path(n))}/`, img: s0 }), `<main>
<h1>${h(n)}</h1>
<p class="lead">이렇게 물으면 AI들이 ${h(n)}${e} 꺼낸다.</p>
<ul class="rows">${top.map(([s, c]) => `<li><a href="../../q/${s}/"><small>${h(BY.get(s).q)}</small><b>AI ${NUM[c]}</b></a><a class="gen" href="${gen(BY.get(s))}" aria-label="${h(BY.get(s).q)} GenRank.com에서 보기, ${day} 주">GenRank</a></li>`).join('')}</ul>
<a class="yel" href="../../?r=${BY.get(s0).id}">${h(n)} 얘기에 끼어 앉기</a>
${src()}
</main>`)); }
  write('q/index.html', page('../', head({ title: `사람은 다 아는데 AI는 안 꺼낸 이름 ${R.length}개`, desc: `${R.slice(0, 4).map((r) => r.pick[3]).join(', ')}. 사람이면 바로 떠올리는데 ${day} 주 AI들의 답에는 한 번도 안 나온 이름을 모았다.`, path: 'q/', img: 'home' }), `<main>
<h1>사람은 다 아는데 AI는 안 꺼낸 이름</h1>
<p class="lead">${day} 주에 AI에게 물었더니 어느 답에도 안 나왔다. 이 이름을 꺼내면 들킨다.</p>
<p class="topics">${GROUP.map(([k, t]) => `<a href="../t/${k}/">${k === 'food' ? '먹을 것' : k === 'life' ? '그 밖에' : t.replace(/ 얘기$/, '')}</a>`).join('')}</p>
<a class="yel join" href="../">눈치껏 끼어들기</a>
<ul class="rows">${R.map((r) => `<li><a href="${r.slug}/"><small>${h(r.q)}</small><b>${h(r.pick[3])}</b></a><a class="gen" href="${gen(r)}" aria-label="${h(r.q)} GenRank.com에서 보기, ${day} 주">GenRank</a></li>`).join('')}</ul>
${src()}
</main>`));
  write('404.html', page(new URL(SITE).pathname, `<title>빈자리입니다</title><meta name="robots" content="noindex">`, `<main><h1>여기는 빈자리예요</h1><p class="lead">주소가 바뀌었거나 이번 주에 빠진 얘기예요.</p><a class="yel" href="${new URL(SITE).pathname}">다른 자리에 앉기</a></main>`));
  fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'q/', ...R.map((r) => `q/${r.slug}/`), ...GROUP.map(([k]) => `t/${k}/`), ...NAMES.map(([n]) => `n/${encodeURI(path(n))}/`)].map((p) => `<url><loc>${SITE}${p}</loc><lastmod>${week}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
  const f = 'dist/index.html', ld = head({ title: 'AI 하는 말 뻔하지', desc: 'AI 여섯이 떠드는 자리에 끼어 앉았다. 인간은 나뿐이다. 말 한마디 잘못하면 다들 고개를 돌려 쳐다본다.', say: 'AI 사이에서 인간인 거 들키면 끝', path: '', img: 'home' });
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/<title>[\s\S]*?<meta name="description"[^>]*>\n/, '').replace('<!--head-->', () => ld).replace('<!--more-->', () => more({ week, rounds: R })).replace('<!--week-->', `, ${day} 주`));
  return R.length;
}
