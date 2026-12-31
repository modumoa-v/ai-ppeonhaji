import data from '../data/rounds.json';
import { AT, PLACES, TIP } from './places.mjs';
import { RULE, deal, hand, shuffle, swallow } from './deal.mjs';
import * as G from './gaze.mjs';
import * as S from './sound.mjs';
const $ = (s, r = document) => r.querySelector(s), R = data.rounds, stage = $('#stage'), panel = $('#panel'), said = $('#said'), cam = $('#cam'), vig = $('#vig'), lids = $('#lids'), caught = $('#caught');
const h = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem('mot.' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('mot.' + k, JSON.stringify(v)); } catch {} } };
let run = 0;
const FAST = +new URLSearchParams(location.search).get('빨리') || 1; // 점검용
let pace = 1;
const wait = (ms, me = run) => new Promise((ok, no) => setTimeout(() => (me === run ? ok() : no('그만')), ms * pace / FAST));
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const HEAR = RULE.hear, SECS = RULE.secs, FULL = RULE.full, COST = RULE.cost;
// 의심: 눈금은 안 보여 준다. 수상한 말을 한 순간에만 쌓인 만큼 쳐다보고, 다음 얘기에서는 다시 웃는다. 다섯이면 끝
// 사람이면 바로 떠올리는데 AI는 아무도 안 꼽은 이름을 말했을 때
const ODD = [['……방금 그거, 누가 말했어요?', '……뭔가 사람처럼 말하시네요?', '……말투가 좀 사람 같은데요?', '……지금 좀 이상했는데'], ['……꼭 사람이 말하는 거 같네요?', '……방금 되게 사람 같았어요', '……그건 사람들이나 하는 소린데', '……AI가 그런 말도 해요?'], ['……혹시 사람이세요?', '……설마 여기 사람이 있어요?', '……어디서 사람 냄새 안 나요?', '……우리 다 AI 맞죠?']];
// AI가 했을 법한 말이라 살짝만 갸웃할 때, 동료가 할 말을 내가 먼저 했을 때
const SOFT = ['그 얘기는 처음 듣는데요…?', '어, 그건 아무도 안 꼽았는데…', '음, 그건 좀 의외네요…'], SAME = ['저도 방금 그 말 하려고 했어요!', '그 얘기 나올 줄 알았어요!', '그건 빠지면 섭섭하죠!'];
const any = (a) => a[Math.random() * a.length | 0];
const at = (name) => (name ? (stage.dataset.at = name) : stage.dataset.at);
let here = 0;
const pics = (k) => ['', '-heads', '-stare'].map((x) => { const i = new Image(); i.src = `pic/${PLACES[k].key}${x}.webp`; return i; });
async function enter(k) { here = k; const p = PLACES[k], [bg, hd] = pics(k); $('#bg').src = bg.src; G.seat($('#over'), p.eyes, $('#heads'), hd.src); if (PLACES[k + 1]) pics(k + 1); const ok = await Promise.all([bg, hd].map((i) => i.decode().then(() => true, () => false))); if (ok.includes(false)) oops(); }
// 그림이 안 오면 검은 화면으로 두지 않고 말해 준다
function oops() { const o = $('#oops'); run++; o.hidden = false; $('button', o).onclick = () => location.reload(); }
function reset() { said.replaceChildren(); said.style.cssText = ''; cam.style.cssText = ''; vig.style.cssText = ''; stage.classList.remove('still'); stare(); }
// 의심은 속으로만 쌓인다. 얘기가 바뀌면 다들 다시 웃는다
let doubt = 0; const stare = () => G.all(0);
// 줄은 브라우저에 맡기지 않고 띄어쓰기에서 직접 나눈다. 맡기면 글은 접혀도 상자는 안 줄어 옆이 휑하고, 폰마다 끊는 자리가 다르다
// 제일 적은 줄 수로, 줄 길이가 고르게. "한|달"이나 "할|수"처럼 붙어 다니는 말 사이는 되도록 안 끊는다
const CLING = /^(한|두|세|네|몇|첫|안|못|더|잘|꼭|좀|또|그|이|저|제|내|왜|막|딱)$/, HANG = /^(게|(수|거|건|걸|것|때|데|적|줄|번|달|잔|개|명|곳)(도|가|이|은|는|만|에|예요|죠|밖에)?|줘)[…?!.]*$/;
// 줄이 끝나도 되는 말: 토씨나 이음말로 끝나는 낱말. "해외|직구", "오천|원", "갈|때"처럼 맨 이름씨나 꾸미는 말에서 끊으면 말이 갈라진다
const REST = /(은|는|이|가|을|를|에|에선|에서|에게|한테|도|만|로|랑|와|과|의|면|면서|고|서|며|까지|부터|보다|마다|밖에|처럼|대로|지만|는데|은데|던데|니까|려고|다가|때|다들|게|히|이나|이라|라도|해도|봐도|줘도|[,!?.…])$/;
function cut(ws, lim) {
  const last = ws.length - 1;
  for (let n = 1; ; n++) {
    let best = Infinity, ends; const go = (i, left, cost, got) => {
      for (let j = left > 1 ? i : last; j <= last - left + 1; j++) {
        const w = ws[j].r - ws[i].l; if (w > lim && n <= last) break;
        const c = Math.max(cost, w) , p = j < last && (CLING.test(ws[j].t.trim()) || HANG.test(ws[j + 1].t.trim())) ? 4 : j < last && (!REST.test(ws[j].t.trim()) || /[하있없르읽먹]는$/.test(ws[j].t.trim())) ? 3 : 0;
        if (left === 1) { if (c + got.p < best) { best = c + got.p; ends = [...got.e, j]; } } else go(j + 1, left - 1, c, { p: got.p + p, e: [...got.e, j] });
      }
    };
    go(0, n, 0, { p: 0, e: [] }); if (ends) return ends.map((e, k) => ws.slice(k ? ends[k - 1] + 1 : 0, e + 1).map((x) => x.t).join(''));
  }
}
// cap은 한 줄에 넣을 글자 폭(em), room은 상자가 쓸 수 있는 폭(px). *낱말*이 줄에 걸치면 줄마다 다시 열고 닫는다
function fold(b, text, cap, room, draw = h) {
  const parts = text.match(/\S+\s*/g) ?? [text]; b.style.whiteSpace = 'nowrap'; b.innerHTML = parts.map((t) => `<b class="ln w">${h(t.trim().replaceAll('*', ''))}</b>`).join(' ');
  const cs = getComputedStyle(b), fs = parseFloat(cs.fontSize), edge = parseFloat(cs.borderLeftWidth) * 2, pad = parseFloat(cs.paddingLeft) * 2 / fs, ws = [...b.children].map((e, k) => ({ t: parts[k], l: e.offsetLeft / fs, r: (e.offsetLeft + e.offsetWidth) / fs }));
  b.fit = (small = 1) => { let on = false; b.innerHTML = cut(ws, Math.min(cap, (room - edge) / fs / small - pad)).map((t) => { const s = (on ? '*' : '') + t; if (t.split('*').length % 2 === 0) on = !on; return `<b class="ln">${draw(on ? s.trimEnd() + '* ' : s)}</b>`; }).join(''); };
  b.style.whiteSpace = ''; b.fit(); return b;
}
const inside = () => { const c = getComputedStyle(panel); return Math.min(panel.clientWidth - parseFloat(c.paddingLeft) * 2, 560); };
// 말풍선: 왼쪽 사람은 왼쪽 줄, 오른쪽 사람은 오른쪽 줄. 첫마디가 얼굴 바로 위에 뜨고 다음 말은 그 위로 쌓인다
// 사이는 꼬리가 들어갈 만큼 벌린다. 자리가 모자라면 글씨를 조금씩 줄인다. 한 말은 지우지 않는다
const FLOOR = .336, WAYS = [1, .95, .9, .85, .8, .75, .7];
// 아래에서부터 쌓고 제일 높은 자리를 돌려준다. low는 꼬리가 계속 남는 맨 아래 말, gap은 꼬리가 쓸 수 있는 틈(px)
function pile(col) { let y = $('#scene').offsetHeight * FLOOR; col.forEach((b, k) => { const g = parseFloat(getComputedStyle(b).fontSize) * .95; b.style.top = (y -= b.offsetHeight) + 'px'; if (k) b.dataset.gap = g; else b.dataset.low = 1; y -= g; if (k === col.length - 1) y += g; }); return y; }
function stack() {
  const all = [...said.children], cols = [0, 1].map((c) => all.filter((b) => +b.dataset.side === c));
  for (const small of WAYS) { said.style.setProperty('--small', small); all.forEach((b) => b.fit(small)); if (Math.min(...cols.map(pile)) >= 5) return; }
}
// 앞사람들 말은 처음부터 자리를 다 잡아 두고 하나씩 나타나게 한다. 한 번 뜬 말풍선은 밀리지도 줄지도 않는다
const make = (who, text, cls) => { const b = document.createElement('span'); b.className = cls; b.dataset.side = who > 2 ? 1 : 0; said.append(b); return fold(b, text, 12, said.offsetWidth * (cls === 'yet' ? .48 : .74)); };
const across = (b, x, lo, hi) => { const w = b.offsetWidth / $('#scene').offsetWidth * 50; b.style.left = Math.min(hi - w, Math.max(lo + w, x)) + '%'; };
function lay(lines) {
  const all = lines.map(([who, , text]) => make(who, text, 'yet')); stack();
  all.forEach((b, k) => { const [x] = AT[lines[k][0]]; b.dataset.side > 0 ? across(b, x, 50.6, 99) : across(b, x, 1, 49.4); }); return all;
}
// 꼬리는 말한 사람 쪽으로 짧게 뻗기만 한다. 머리까지 이으면 바늘처럼 길어진다. 상자 테두리를 하얗게 덮고 옆선만 그어 한 덩어리로 보이게 한다
const clear = () => said.querySelectorAll('span:not(.re,[data-low]) > .tip').forEach((e) => e.remove());
function tail(b, who, up = false) {
  const box = $('#scene'), cs = getComputedStyle(b), fs = parseFloat(cs.fontSize), e = parseFloat(cs.borderLeftWidth), w = b.offsetWidth, hi = b.offsetHeight, r = parseFloat(cs.borderTopLeftRadius) + fs * .5;
  const to = TIP[who][0] / 1024 * box.offsetWidth - (parseFloat(b.style.left) / 100 * box.offsetWidth - w / 2), x = Math.max(r, Math.min(w - r, to)), far = up ? Infinity : TIP[who][1] / 1536 * box.offsetHeight - b.offsetTop - hi;
  const len = Math.min(fs * (up ? .85 : 1.2), Math.max(fs * .7, far * .8), b.dataset.gap ? b.dataset.gap - e / 2 - 2 : Infinity), dx = Math.max(-fs * .7, Math.min(fs * .7, (to - x) * .5 + (x - w / 2) * .12)), k = fs * .52, d = up ? -1 : 1, y0 = up ? e / 2 : hi - e / 2, y = (v) => (y0 + v * d).toFixed(1), n = (v) => v.toFixed(1);
  const side = `L${n(x - k)} ${y(0)}Q${n(x - k * .45 + dx * .3)} ${y(len * .5)} ${n(x + dx)} ${y(len)}Q${n(x + k * .6 + dx * .5)} ${y(len * .5)} ${n(x + k)} ${y(0)}`;
  b.insertAdjacentHTML('beforeend', `<svg class="tip" aria-hidden="true" style="left:${-e}px;top:${-e}px" width="${w}" height="${hi}"><path d="M${n(x - k)} ${y(-e)}${side}L${n(x + k)} ${y(-e)}" fill="#fff"/><path d="M${side.slice(1)}" fill="none" stroke="#0a0a0a" stroke-width="${e}" stroke-linejoin="round" stroke-linecap="round"/></svg>`);
}
async function speak(who, b) {
  const text = b.textContent; b.className = ''; tail(b, who); G.talk(who); S.talk(who, text.length); if (Math.random() < .5 && doubt < 3) S.laugh(1); await wait(650 + text.length * 48); G.talk(-1); clear();
}
// 내 말에 붙는 한마디는 얼굴 아래 빈 탁자에 띄운다. re는 그 사람 쪽에, low는 가운데 검게
function bubble(who, text, cls) { said.querySelectorAll('.re,.low').forEach((b) => b.remove()); const b = make(who, text, cls); b.style.top = '61%'; if (cls === 're') { across(b, who > 2 ? 72 : 28, 3, 97); tail(b, who, true); } else b.style.left = '50%'; return b; }
// 짧은 폰에서는 아래 글자와 겹치는 만큼만 올린다
const lift = (b, e) => { const y = e.getBoundingClientRect(), at = said.getBoundingClientRect(), d = at.top + b.offsetTop + b.offsetHeight + 6 - y.top; if (d > 0 && y.left < at.left + b.offsetLeft + b.offsetWidth / 2 + 4) b.style.top = b.offsetTop - d + 'px'; };
const TURN = [3, 1, 4, 2, 0, 5]; // 고개가 돌아오는 순서
// 자리마다 나온 이름과 고른 이름을 모아 뒀다가 판이 끝나거나 나갈 때 한 번만, 누구인지 없이 보낸다(worker/pick.mjs). 연습과 점검은 안 센다
let picks = []; const count = (end) => { const d = JSON.stringify({ end, picks }), any = picks.length; picks = []; try { if (any && FAST === 1 && !/^(localhost|127\.)/.test(location.hostname)) navigator.sendBeacon(new URL('pick', $('script[src*="app.js"]').src), d); } catch {} };
addEventListener('pagehide', () => count(-1));
// 한 자리. 고른 말 {k 번호, text}를 돌려준다. 못 고르면 k가 -1, 삼켜서 넘어가면 글자
async function sit(r, n, first, bag) {
  reset(); at('play'); panel.innerHTML = ''; S.room(); S.laugh(3 - (doubt >> 1)); await wait(500);
  const heard = shuffle(r.lines, Math.random).slice(-HEAR[n]), last = store.get('last') ?? {};
  for (const [k, b] of lay(heard).entries()) await speak(heard[k][0], b);
  let left = hand(r, n, Math.random, heard, last[r.id]), call = true; const good = left.find((x) => !x.k); store.set('last', { ...last, [r.id]: [...(last[r.id] ?? []), ...left.map((x) => x.key)].slice(-24) });
  for (;;) {
    const k = await choose(r, left, first ? 0 : SECS[n], bag, call, !n && call); call = false; picks.push([r.id, left.map((x) => x.key), left.findIndex((x) => x.k === k.k), k.k === 0 ? 1 : 0, k.gulp ? 1 : 0]); if (!k.gulp) return k;
    // 삼켰다
    bag.gulp = false; left = left.filter((x) => x.k !== k.k); const how = swallow(k.k), who = r.id % 2 ? 1 : 4; panel.innerHTML = '<div id="mine" class="gulp"></div>'; fold($('#mine'), k.text, 10.5, inside()); S.gulp(); await wait(850);
    if (how === 'said') { panel.innerHTML = ''; bubble(who, good.text, 're'); G.talk(who); S.talk(who, 5); await wait(1500); G.talk(-1); return 'said'; }
    if (how === 'over') return 'over';
    G.turn(who, FAST); S.turn(1); bubble(who, '방금 뭐라고 하려고 했어요?', 're'); await wait(1500);
  }
}
// 셋(다시 고를 때는 둘) 중에 하나. 삼키기를 누르면 고른 말을 삼킨다
// 차례로 올라온다: 앞자리 사람이 나를 부르고(call), 첫 자리에서는 내 생각이 뜨고(hint), 그다음 고를 말. 재는 시간은 고를 말이 나온 때부터
async function choose(r, ks, secs, bag, call, hint) {
  const me = run, HINT = 'AI라면 뭐라고 할까?', who = r.id % 2 ? 5 : 0; stage.classList.remove('gulping');
  panel.innerHTML = `<h2 class="wait">${HINT}</h2><div id="picks" class="wait">${ks.map(({ k, text }) => `<button class="yel" data-k="${k}">${h(text)}</button>`).join('')}</div>${bag.gulp ? '<button id="gulp" class="wait" aria-pressed="false">말 하나 삼키기</button>' : ''}`;
  const head = $('h2', panel);
  if (call) { const t = PLACES[here].ask; lift(bubble(who, t, 're'), head); G.talk(who); S.talk(who, t.length); await wait((hint ? 650 : 450) + t.length * 45); G.talk(-1); }
  if (hint) { head.className = 'up'; await wait(call ? 1100 : 500); }
  $('#picks').className = ''; $('#gulp')?.classList.remove('wait');
  return new Promise((done, no) => {
    const T = []; let gulp = false; const stop = (k) => { T.forEach(clearTimeout); panel.onclick = null; stage.classList.remove('gulping'); said.querySelector('.re')?.remove(); me === run ? done({ k: -1, text: '……', ...ks.find((x) => x.k === k), gulp: gulp && k >= 0 }) : no('그만'); };
    panel.onclick = (e) => { const b = e.target.closest('[data-k]'), g = e.target.closest('#gulp'); if (b) stop(+b.dataset.k); else if (g) { gulp = !gulp; stage.classList.toggle('gulping', gulp); g.setAttribute('aria-pressed', gulp); g.textContent = gulp ? '그냥 말하기' : '말 하나 삼키기'; head.textContent = gulp ? '어떤 말을 삼킬까?' : HINT; head.className = gulp || hint ? '' : 'wait'; } };
    // 늦을수록 웃던 고개가 하나씩 돌아온다
    if (secs) { const ms = secs * 1000 / FAST; TURN.forEach((s, k) => T.push(setTimeout(() => { S.turn(k); G.turn(s, FAST); }, ms * (.45 + .5 * k / TURN.length)))); T.push(setTimeout(() => { gulp = false; stop(-1); }, ms)); }
  });
}
// 글자는 처음부터 다 깔아 두고 하나씩 보이게 한다. 뒤에 나올 문항(과 연습의 속말) 자리도 미리 잡아 둬서 먼저 뜬 말이 안 밀린다
const letters = (t) => [...t].map((c) => `<i>${h(c)}</i>`).join(''), slot = (r, note) => `<p class="typed wait" aria-label="${h(r.q)}"></p>${note ? '<p class="think wait"></p>' : ''}`, fill = (r, note) => { fold($('.typed', panel), r.q, 13, inside(), letters); if (note) fold($('.think', panel), note, 15, inside(), pen); };
// 내 말은 내 입으로 하듯 한 글자씩 나온다
async function mine(text, r, note) {
  panel.innerHTML = `<div id="mine" aria-label="${h(text)}"></div>${slot(r, note)}`; fold($('#mine'), text, note && stage.offsetHeight < stage.offsetWidth * 1.9 ? 16 : 13, inside(), letters); fill(r, note); /* 연습은 속말까지 있어 짧은 폰에서는 되도록 한 줄 */ const all = [...$('#mine').querySelectorAll('i')]; S.me();
  for (let k = 0; k < all.length; k++) { all[k].className = 'on'; if (k % 5 === 3) S.syl(k + 1); await wait(all[k].textContent === ' ' ? 60 : 34); }
  await wait(text === '……' ? 350 : 300);
}
// AI에게 실제로 던진 질문을 채팅창에 치듯 보여 준다
const topic = () => { const p = $('.typed', panel), all = [...p.querySelectorAll('i')], me = run; p.classList.remove('wait'); let k = 0; return new Promise((ok) => { const t = setInterval(() => { if (me !== run || k >= all.length) { clearInterval(t); return ok(); } if (k) all[k - 1].className = 'on'; all[k++].className = 'on cur'; }, 38 / FAST); }); };
// 한 번에 하나씩: 문항이 다 쳐지고, 한 박자 쉬고, 대사가 나오고, 읽을 만큼 둔다. 급하면 화면을 누른다
const rest = (ms) => Promise.race([wait(ms), tap()]);
async function tell(r, say, len = 0) { pace = 1; await topic(); await rest(say ? 750 : 1900); if (say) { say(); await wait(300); await rest(1700 + len * 55); } }
// 틀린 순간: 내 말이 잿빛으로 식어 기울고, 화면이 덜컥하며 어두워진다.
const chill = (dark) => { $('#mine')?.classList.add('bad'); S.wrong(); stage.classList.add('jolt'); setTimeout(() => stage.classList.remove('jolt'), 260); vig.style.transition = 'opacity .1s'; vig.style.opacity = dark; };
async function passed(r, other) {
  const re = other ? any(SAME) : r.re[0];
  stare(); S.laugh(5); const who = TURN[5 - (r.id % 2)]; stage.classList.add('haha'); setTimeout(() => stage.classList.remove('haha'), 700); pace = 1; await wait(700);
  await tell(r, () => { bubble(who, re, 're'); G.talk(who); S.talk(who, 5); }, re.length);
}
const tap = () => new Promise((ok) => stage.addEventListener('pointerdown', ok, { once: true }));
// 애매한 말: 웃음이 살짝 식고 한 사람이 쳐다본다
// 삼켜서 넘어간 자리: 들킨 것도 맞힌 것도 아니다
async function slid(r, how) { stare(); S.laugh(3); panel.innerHTML = `<p class="ask">${how === 'said' ? '옆에서 먼저 말해 줬다' : '얘기가 그냥 흘러갔다'}</p>${slot(r)}`; fill(r); await wait(500); await tell(r); }
async function meh(r, k) {
  clear(); G.talk(-1); chill(.4); pace = 1; await wait(450); for (const [n, s] of TURN.slice(0, doubt).entries()) { if (n) await wait(680); S.turn(n); G.turn(s, FAST); }
  vig.style.transition = 'opacity 1.5s'; vig.style.opacity = .25; pace = 1; await wait(800); const who = TURN[Math.max(0, doubt - 1)], re = k === 1 ? r.re[1] : any(SOFT);
  await tell(r, () => { bubble(who, re, 're'); S.talk(who, 3); }, re.length);
}
let told = []; const odd = () => { const all = ODD[doubt < 3 ? 0 : doubt < 5 ? 1 : 2], left = all.filter((x) => !told.includes(x)), x = any(left.length ? left : all); told.push(x); return x; };
// 헛다리: 웃음이 뚝 끊기고, 한 명씩 고개를 돌린다
// 고개는 한 명씩 고른 박자로 돌아온다. 넷이 넘으면 마지막 사람만 한 박자 늦다
async function frozen(r, k) {
  pace = 1; // 얼어붙는 순간은 서두르지 않는다
  S.drop(); stage.classList.add('still'); clear(); G.talk(-1); G.hold(); chill(.62); await wait(k < 0 ? 400 : 800);
  cam.style.transition = 'transform 4.5s cubic-bezier(.3,0,.4,1)'; cam.style.transform = 'scale(1.07)'; // 얼굴만 다가온다
  vig.style.transition = 'opacity 3s'; vig.style.opacity = .85;
  const left = TURN.slice(0, doubt < FULL ? doubt : 6).filter((s) => !G.turned(s)); for (let n = 0; n < left.length; n++) { S.turn(n); G.turn(left[n], FAST); await wait(n === left.length - 2 && n > 1 ? 1150 : 760); }
  await wait(600); const re = k < 0 ? '……왜 대답이 없으세요?' : k > 2 ? odd() : r.re[2];
  await tell(r, () => { bubble(5, re, 'low'); S.talk(5, 4); }, re.length + 8);
}
async function blink(mid) { lids.className = 'shut'; await wait(340); await mid(); lids.className = ''; await wait(260); }
async function place(k, word = '또 졸았다') { await blink(async () => { at('play'); reset(); panel.innerHTML = ''; const p = $('#place'); p.innerHTML = `<small>${word}</small>${PLACES[k].name}`; p.hidden = false; lids.className = ''; await Promise.all([enter(k), wait(1150)]); lids.className = 'shut'; await wait(300); p.hidden = true; }); }
// 다 쳐다봤다. 여기 여섯은 전부 AI고, 사람은 나뿐이었다
async function shown(slips, nth, fresh) {
  // 얼굴 그림이 다 준비된 뒤에 바꾼다. 먼저 바꾸면 그림 자리가 비어 글자가 위에 비친다
  const p = PLACES[here], face = new Image(); face.alt = '여섯 사람이 얼굴을 들이밀고 나를 쳐다본다'; face.src = `pic/${p.key}-stare.webp`; await Promise.race([face.decode().catch(() => {}), wait(1500)]);
  at('caught'); S.slam(); const worst = slips.reduce((a, b) => (COST(b.r, b.k) >= COST(a.r, a.k) ? b : a)), { r, k } = worst;
  caught.innerHTML = `<div class="talk"><div class="word">너, 인간이지?</div><p class="nth late" style="animation-delay:.55s">${fresh ? '오늘의 자리, ' : ''}${nth}번째 말에서 들킴</p><p class="ask late" style="animation-delay:.9s">${k < 0 ? '……' : `“${h(r.me[k])}”`}</p><div class="act late" style="animation-delay:1.5s"><button class="yel" id="send">친구도 앉혀 보기</button><div class="two"><button class="line" id="why">왜 들켰지?</button><button class="line" id="again">다시 하기</button></div><p class="src">출처: <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank.com</a></p></div></div>`;
  caught.prepend(face); caught.hidden = false; { const e = $('.ask', caught); fold(e, e.textContent, 99, e.parentElement.clientWidth - 32); } stage.classList.add('shake'); setTimeout(() => stage.classList.remove('shake'), 320); const pk = here;
  $('#send').onclick = () => send(r, k, pk, nth, fresh); $('#again').onclick = () => play(); $('#why').onclick = () => why(slips);
}
// 끝난 뒤에만 까닭을 보여 준다: 틀린 자리마다 내가 꺼낸 이름과 AI가 꺼낸 이름, 몇 곳이 말했는지만 나란히
const NUM = ['없음', '한', '두', '세', '네', '다섯', '여섯'];
function why(slips) {
  const d = $('#who'), side = (who, name, n) => `<p><small>${who}</small><b>${h(name)}</b><i>${n}</i></p>`;
  d.innerHTML = `<p class="top">AI 여섯 중 몇 곳이 말했나</p>${slips.map(({ r, k }) => `<article><h2><a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener" title="GenRank에서 보기">${h(r.q)}</a></h2><div>${side('나', k < 0 ? '……' : r.pick[k], k < 0 ? '대답 못 함' : r.n[k] + '곳')}${side('AI', r.pick[0], r.n[0] + '곳')}</div></article>`).join('')}<p class="src">출처: GenRank.com, ${data.week.replaceAll('-', '.')} 주. 대사는 지어낸 것</p><button class="line">닫기</button>`;
  d.showModal(); d.scrollTop = 0; d.onclick = (e) => { if (e.target === d || e.target.closest('.line')) d.close(); };
}
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.className = 'on'; setTimeout(() => (e.className = ''), 1800); };
const send = (r, k, pk, nth, fresh) => give(`AI 여섯 사이에 끼었다가 ${fresh ? '오늘의 자리 ' : ''}${nth}번째 말에서 들켰다.${k < 0 ? ' 대답을 못 했다.' : ` “${r.me[k]}”`} 너는?`, new URL(`q/${r.slug}/?a=${k}&p=${pk}`, location.origin + location.pathname).href);
async function give(text, url) { try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(`${text}\n${url}`); toast('복사했어요. 친구한테 붙여 넣으세요.'); } catch (e) { if (e.name !== 'AbortError') toast('복사가 안 됐어요.'); } }
// 끝까지 버티면 내가 한 말을 카드로 넘겨 본다. 넘기면 그 말을 했던 자리로 바뀌고, 똑같이 말한 AI가 머리 위로 외친다
const MANY = ['아무도 안', '하나만 똑같이', '둘이 똑같이', '셋이 똑같이', '넷이 똑같이', '다섯이 똑같이'];
const same = ({ name, hit }) => (!name ? '대답을 못 했다' : hit.length > 5 ? '여섯 AI가 다 똑같이 말했다' : `여섯 AI 중 ${MANY[hit.length]} 말했다`);
function cry(hit, text) {
  const all = [...hit].map((c, n) => { const b = document.createElement('span'), room = said.offsetWidth * .47; b.className = 'cry'; b.textContent = text; b.dataset.who = c; b.style.animationDelay = n * 70 + 'ms'; said.append(b); if (b.offsetWidth > room) b.style.fontSize = parseFloat(getComputedStyle(b).fontSize) * room / b.offsetWidth + 'px'; return b; });
  pile(all.filter((b) => b.dataset.who < 3)); pile(all.filter((b) => b.dataset.who > 2).reverse());
  for (const b of all) { const who = +b.dataset.who, x = [16, 23, 33, 67, 77, 84][who]; who > 2 ? across(b, x, 50.6, 99) : across(b, x, 1, 49.4); tail(b, who); }
}
async function out(log) {
  at('end'); doubt = 0; reset(); S.music(); S.laugh(6);
  panel.innerHTML = `<p class="ask">끝까지 안 들켰다</p><div class="hist" tabindex="0" role="group" aria-label="내가 한 말">${log.map((l) => `<article><small>${h(l.r.q)}</small><p>${h(l.text)}</p><b>${same(l)}</b></article>`).join('')}</div><div class="dots" aria-hidden="true">${'<i></i>'.repeat(log.length)}</div><button class="yel" id="send">친구도 앉혀 보기</button><button class="quiet" id="again">다시 하기</button><p class="src">출처: <a target="_blank" rel="noopener">GenRank.com</a>, ${data.week.replaceAll('-', '.')} 주</p>`;
  for (const e of panel.querySelectorAll('.hist p,.hist small')) fold(e, e.textContent, 99, e.parentElement.clientWidth - 20);
  $('#again').onclick = () => play(); $('#send').onclick = () => give('AI 여섯 사이에서 인간인 거 끝까지 안 들켰다. AI 하는 말 뻔하지.', location.origin + location.pathname);
  const hist = $('.hist'), cards = [...hist.children], dots = [...$('.dots').children], step = () => (cards[1]?.offsetLeft ?? 1) - cards[0].offsetLeft || 1, idx = () => Math.max(0, Math.min(log.length - 1, Math.round(hist.scrollLeft / step()))), to = (i) => hist.scrollTo({ left: i * step(), behavior: 'smooth' });
  let now = -1, t; const mark = () => dots.forEach((d, i) => (d.className = i === idx() ? 'on' : '')), show = async () => {
    const i = idx(), l = log[i]; if (i === now || !hist.isConnected) return; now = i; said.replaceChildren(); $('.src a').href = 'https://www.genrank.com/ko-kr/q/' + l.r.slug;
    if (here !== l.place) await enter(l.place); if (now !== i || !hist.isConnected) return; cry(l.hit, l.name + '!'); if (l.hit) S.laugh(Math.ceil(l.hit.length / 2));
  };
  hist.onscroll = () => { mark(); clearTimeout(t); t = setTimeout(show, 90); };
  hist.onclick = (e) => { const i = cards.indexOf(e.target.closest('article')); if (i >= 0) to(i); }; hist.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); to(Math.max(0, Math.min(log.length - 1, idx() + d))); } };
  mark(); show();
}
// 본 얘기를 본 차례대로 적어 둔다
const been = (l) => { const ids = l.map((x) => x.id); store.set('seen', [...(store.get('seen') ?? []).filter((x) => !ids.includes(x)), ...ids]); };
async function play(one) {
  run++; S.wake(); S.quiet(); caught.hidden = true; $('#place').hidden = true; if (location.search && !one) history.replaceState(null, '', FAST > 1 ? '?빨리=' + FAST : location.pathname);
  const day = today(), fresh = store.get('day') !== day, seen = store.get('seen') ?? [], slips = [], log = [], bag = { gulp: true }; let streak = 0; doubt = 0; picks = [];
  // 보낸 링크로 왔으면 친구가 들킨 얘기부터 앉는다
  const list = deal(R, fresh && !one ? rng(day) : Math.random, one ? [...seen, one.r.id] : seen); if (one) list.splice(0, 1, one.r); store.set('day', day);
  const from = one ? one.p : fresh ? 0 : (Math.random() * PLACES.length) | 0;
  try {
    for (let n = 0; n < list.length; n++) {
      const pk = (from + (n >> 1)) % PLACES.length, r = list[n]; pace = RULE.pace(n);
      if (n === 0) { await place(pk, '깜빡 졸았다'); } else if (!(n % 2)) await place(pk);
      const did = await sit(r, n, n === 0 && (!store.get('done') || !!one), bag);
      if (typeof did === 'string') { been(list.slice(0, n + 1)); await slid(r, did); continue; }
      const k = did.k, c = COST(r, k, n);
      [doubt, streak] = RULE.next(doubt, streak, c, n); if (k) slips.push({ r, k }); log.push({ r, text: did.text, name: did.key, place: here, hit: did.other ? r.lines.find((l) => l[1] === did.key)[5] : r.h[k] ?? '' }); // 두 번 이어서 잘 넘기면 한 사람이 고개를 돌린다
      await mine(did.text, r); store.set('done', 1); been(list.slice(0, n + 1));
      if (k === 0) await passed(r, did.other); else if (c === 1 && doubt < FULL) await meh(r, k); else await frozen(r, k);
      if (one && n === 0) { toast(one.a > 0 && r.me[one.a] ? `친구는 “${r.me[one.a]}”라고 했다` : '친구는 여기서 말을 못 했다'); await wait(900); }
      if (doubt >= FULL) { count(n + 1); return await shown(slips, n + 1, fresh && !one); }
    }
    count(0);
    await out(log);
  } catch (e) { if (e !== '그만') throw e; }
}
// 연습 한 번: 설명 대신 쉬운 자리에서 티를 한 번 내 보고 한 번 넘겨 본다. 속으로 하는 말만 짧게 붙는다
// *낱말*에는 형광펜이 그어진다
const pen = (t) => h(t).replace(/\*(.+?)\*/g, '<u>$1</u>');
async function think(text) { const kept = $('.think.wait'); if (kept) kept.classList.remove('wait'); else { $('.think')?.remove(); const p = document.createElement('p'); p.className = 'think'; panel.append(p); fold(p, text, 15, inside(), pen); } await wait(350); await Promise.race([wait(1000 + text.length * 70), tap()]); }
async function practice() {
  run++; S.wake(); S.quiet(); told = []; doubt = 0; pace = 1; const r = R.find((x) => x.q.includes('배달 서비스')) ?? R.find((x) => !x.lv && x.n[0] > 4) ?? R[0];
  let left = shuffle([0, 3].map((k) => ({ k, text: r.me[k] })), Math.random);
  try {
    await place(0, '깜빡 졸았다'); S.room(); S.laugh(3); await wait(500);
    for (const [k, b] of lay(r.lines.slice(0, 3)).entries()) await speak(r.lines[k][0], b);
    // 무엇을 듣고 알아챘는지: 들은 이름에 줄이 그어진다
    r.lines.slice(0, 3).forEach(([, name, line], k) => { const b = said.children[k]; if (line.includes(name)) { for (const l of b.children) l.innerHTML = l.innerHTML.replace(h(name), (x) => `<u>${x}</u>`); b.style.setProperty('--d', k * .28 + 's'); } });
    await wait(1000); await think(`*${r.t}* 얘기네.`); let call = true;
    while (left.length) {
      const { k, text } = await choose(r, left, 0, {}, call, true); call = false; left = left.filter((x) => x.k !== k); const note = k ? `${r.pick[k]}? *아무도 안 꺼낸* 이름이다. 사람인 게 티 났다.` : `${r.pick[0]}! *AI ${NUM[r.n[0]]} 곳*이 꺼낸 이름이다. 안 들켰다.`; await mine(text, r, note);
      if (k) { doubt = 2; await frozen(r, k); } else await passed(r);
      await think(note);
      if (!left.length) break;
      stage.classList.remove('still'); cam.style.cssText = vig.style.cssText = said.style.cssText = ''; [...said.children].slice(3).forEach((b) => b.remove()); clear(); stare(); panel.innerHTML = ''; S.room();
      await think(k ? '이번엔 *AI가 할 만한 말*로.' : '*사람 티*를 내면 어떻게 될까.');
    }
    doubt = 0; reset(); panel.innerHTML = '<p class="think"><u>티가 쌓이면</u> 들킨다.<br><u>대답이 늦어도</u> 쳐다본다.<br>곤란한 말 하나는 <u>삼킬 수 있다.</u></p><button class="yel" id="real">이제 진짜로</button>'; $('#real').onclick = () => play();
  } catch (e) { if (e !== '그만') throw e; }
}
$('#try').onclick = practice;
if (FAST > 1) window.probe = { cry, lift, PLACES, speak, tail, fold, inside, letters, ODD, SOFT, SAME, bubble, reset, R, lay, mine, passed, meh, frozen, slid, at, pen, NUM, think, doubt: (v) => (doubt = v), go: () => { run++; } }; // 점검용
// 첫 화면: 누르면 노래와 웃음이 나오면서 두 마디가 천천히 날아온다. 셋째 마디에 다 멈추고, 뭐지 싶을 때 한 사람씩 이쪽을 본다.
// 한참 쳐다보다가, 먼저 본 사람부터 한 명씩 의심을 거두고 다시 웃는다. SAY는 대사가 멈추는 때, LOOK은 눈이 마주치는 때, BACK은 고개를 거두는 때(초)
const SAY = [1.3, 3.3, 5.4], LOOK = [6.7, 7.4, 8, 8.5, 8.95, 10], BACK = [12.6, 13.4, 14.1, 14.7, 15.2, 17];
const go = $('#go'), subs = [...document.querySelectorAll('.sub b')], till = (t0, t) => new Promise((ok) => setTimeout(ok, t0 + t * 1000 - performance.now())), first = () => at() === 'first';
async function stared(t0, from = 0) { for (const [k, s] of TURN.entries()) { await till(t0, LOOK[k] - from - .19); if (!first()) return; S.turn(k); G.turn(s); }
  for (const [k, s] of TURN.entries()) { await till(t0, BACK[k] - from); if (!first()) return; G.back(s); S.chuckle(s, .05 + k * .012); }
  await till(t0, BACK[5] + .7 - from); if (first()) { S.music(); S.laugh(4); } }
async function begin() {
  stage.removeEventListener('click', start); go.disabled = true; go.textContent = '눈치껏 끼어들기'; S.wake(); S.music(); S.laugh(4);
  const t0 = performance.now(); subs.forEach((b, k) => (b.style.animationDelay = SAY[k] - .2 + 's')); stage.classList.add('in');
  const ready = () => { if (!go.disabled) return; subs.forEach((b) => (b.style.animationDelay = '')); stage.classList.add('now'); go.disabled = false; go.onclick = () => play(); };
  setTimeout(() => stage.addEventListener('pointerup', () => setTimeout(ready, 60), { once: true }), 400);
  for (const t of [2, 3.9]) { await till(t0, t); if (!first()) return; S.laugh(3); }
  await till(t0, SAY[2]); if (!first()) return; S.drop(); G.hold(); stared(t0); await till(t0, LOOK[5] + .7); ready();
}
const start = (e) => { if (!e.target.closest('#opt')) begin(); };
const P = new URLSearchParams(location.search), sent = R.find((r) => r.id === +P.get('r'));
if (sent) { const p = PLACES[+P.get('p')] ? +P.get('p') : 0; enter(p); stage.classList.add('in', 'now'); stared(performance.now(), 4); $('.sub').innerHTML = `<b>친구가 ${PLACES[p].name}에서 들킨 자리입니다</b>`; go.textContent = '내가 앉아 보기'; go.onclick = () => play({ r: sent, a: +P.get('a'), p }); } else { enter(0); stage.addEventListener('click', start); if (P.get('r')) toast('이번 주에는 빠진 얘기예요. 새 자리에 앉으세요.'); }
$('#snd').onclick = (e) => { const b = e.currentTarget, y = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', y); b.setAttribute('aria-label', y ? '소리 끄기' : '소리 켜기'); S.set(y); };
