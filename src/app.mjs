import data from '../data/rounds.json';
import { AI, AT, PLACES, TIP } from './places.mjs';
import { RULE, deal, hand, shuffle } from './deal.mjs';
import * as G from './gaze.mjs';
import { find, local, question, row, src, today, verdict } from './more.mjs';
import * as S from './sound.mjs';
const $ = (s, r = document) => r.querySelector(s), R = data.rounds, stage = $('#stage'), panel = $('#panel'), said = $('#said'), cam = $('#cam'), vig = $('#vig'), lids = $('#lids'), caught = $('#caught');
const h = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem('mot.' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('mot.' + k, JSON.stringify(v)); } catch {} } };
let run = 0;
const FAST = +new URLSearchParams(location.search).get('빨리') || 1; // 점검용
let pace = 1;
const wait = (ms, me = run) => new Promise((ok, no) => setTimeout(() => (me === run ? ok() : no('그만')), ms * pace / FAST));
const HEAR = RULE.hear, SECS = RULE.secs, FULL = RULE.full, COST = RULE.cost;
// 의심: 눈금은 안 보여 준다. 수상한 말을 한 순간에만 쌓인 만큼 쳐다보고, 다음 얘기에서는 다시 웃는다. 다섯이면 끝
// 사람이면 바로 떠올리는데 AI는 아무도 안 꼽은 이름을 말했을 때
const ODD = [['……방금 그거, 누가 말했어요?', '……뭔가 인간처럼 말하시네요?', '……말투가 좀 인간 같은데요?', '……지금 좀 이상했는데'], ['……꼭 인간이 말하는 거 같네요?', '……방금 되게 인간 같았어요', '……그건 인간들이나 하는 소린데', '……AI가 그런 말도 해요?'], ['……혹시 인간이세요?', '……설마 여기 인간이 있어요?', '……어디서 인간 냄새 안 나요?', '……우리 다 AI 맞죠?']];
// AI가 했을 법한 말이라 살짝만 갸웃할 때, 동료가 할 말을 내가 먼저 했을 때
const SOFT = ['그 얘기는 처음 듣는데요…?', '어, 그건 아무도 안 꼽았는데…', '음, 그건 좀 의외네요…'], SAME = ['저도 방금 그 말 하려고 했어요!', '그 얘기 나올 줄 알았어요!', '그건 빠지면 섭섭하죠!'];
const any = (a) => a[Math.random() * a.length | 0];
const at = (name) => (name ? (stage.dataset.at = name) : stage.dataset.at);
let here = 0;
// 넓은 화면에서는 좌우로 더 그린 그림을 쓴다. 폰은 이 그림들을 내려받지 않는다
const WIDE = matchMedia('(min-aspect-ratio:1/1) and (min-width:760px)'), full = () => WIDE.matches, kept = {}, load = (k, x) => (kept[k + x] ??= Object.assign(new Image(), { onerror: () => delete kept[k + x], src: `pic/${PLACES[k].key}${x}.webp` })), came = (i) => i.decode().then(() => true, () => false);
// 그림은 쓸 차례대로 받는다: 첫 화면, 머리, 곧 앉을 자리, 그다음에 노려보는 얼굴. 한 번 받은 것은 들고 있는다
const base = (k) => (full() ? ['-wide', '-heads', '-side'] : ['-wall', '-heads']).map((x) => load(k, x)), face = (k) => load(k, full() ? '-stare-wide' : '-stare'), lot = () => (Math.random() * PLACES.length) | 0;
let next = store.get('seen')?.length ? lot() : 0, line = 0; // next: 다음 판을 시작할 자리
async function soon(k, f = here) { const me = ++line; await Promise.all(base(k).map(came)); if (me === line) face(f); }
WIDE.addEventListener('change', () => { enter(here, true); const f = $('#caught img'); if (f) f.src = `pic/${PLACES[here].key}-stare${full() ? '-wide' : ''}.webp`; });
const wall = (src) => { const g = $('#bg'); g.src = src; g.parentElement.querySelector('source')?.remove(); };
async function enter(k, keep) {
  here = k; const p = PLACES[k], wide = full(), first = !$('#heads').firstChild, seat = (src) => G.seat($('#over'), p.eyes, $('#heads'), src, keep);
  if (first) { seat(''); if (k) wall(base(k)[0].src); else await came($('#bg')); if (here !== k || wide !== full()) return; }
  const need = base(k), ok = await Promise.all(need.map(came)); if (here !== k || wide !== full()) return;
  if (first) G.dress(need[1].src); else seat(need[1].src); stage.style.setProperty('--side', wide ? `url(${need[2].src})` : 'none'); wall(need[0].src);
  if (ok.includes(false)) return oops(); if (at() === 'first') soon(next, next); else soon((k + 1) % PLACES.length);
}
// 그림이 안 오면 검은 화면으로 두지 않고 말해 준다
function oops() { const o = $('#oops'); run++; o.hidden = false; $('button', o).onclick = () => location.reload(); }
function reset() { said.replaceChildren(); said.style.cssText = ''; cam.style.cssText = ''; vig.style.cssText = ''; stage.classList.remove('still'); stare(); }
// 의심은 속으로만 쌓인다. 얘기가 바뀌면 다들 다시 웃는다
let doubt = 0; const stare = () => G.all(0);
// 줄은 브라우저에 맡기지 않고 띄어쓰기에서 직접 나눈다. 맡기면 글은 접혀도 상자는 안 줄어 옆이 휑하고, 폰마다 끊는 자리가 다르다
// 제일 적은 줄 수로, 줄 길이가 고르게. "한|달"이나 "할|수"처럼 붙어 다니는 말 사이는 되도록 안 끊는다
const CLING = /^(한|두|세|네|몇|첫|안|못|더|잘|꼭|좀|또|그|이|저|제|내|왜|막|딱)$/, HANG = /^(게|(수|거|건|걸|것|때|데|적|줄|번|달|잔|개|명|곳)(도|가|이|은|는|만|에|예요|죠|밖에)?|줘)[…?!.]*$/;
// 줄이 끝나도 되는 말: 토씨나 이음말로 끝나는 낱말. "해외|직구", "오천|원", "갈|때"처럼 맨 이름씨나 꾸미는 말에서 끊으면 말이 갈라진다
const REST = /(은|는|이|가|을|를|에|에선|에서|에게|한테|도|만|로|랑|와|과|의|면|면서|고|서|며|까지|부터|보다|마다|밖에|처럼|대로|지만|는데|은데|던데|니까|려고|다가|때|다들|여기|게|히|이나|이라|라도|해도|봐도|줘도|[,!?.…])$/;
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
// cap은 한 줄에 넣을 글자 폭(em), room은 상자가 쓸 수 있는 폭(px)을 그때그때 재는 함수. 창 크기가 바뀌면 fit을 다시 부른다. *낱말*이 줄에 걸치면 줄마다 다시 열고 닫는다
function fold(b, text, cap, room, draw = h) {
  const parts = text.match(/\S+\s*/g) ?? [text]; b.style.whiteSpace = 'nowrap'; b.innerHTML = parts.map((t) => `<b class="ln w">${h(t.trim().replaceAll('*', ''))}</b>`).join(' ');
  const fs = parseFloat(getComputedStyle(b).fontSize), ws = [...b.children].map((e, k) => ({ t: parts[k], l: e.offsetLeft / fs, r: (e.offsetLeft + e.offsetWidth) / fs }));
  b.fit = () => {
    const cs = getComputedStyle(b), px = parseFloat(cs.fontSize), lines = cut(ws, Math.min(cap(), (room() - parseFloat(cs.borderLeftWidth) * 2 - parseFloat(cs.paddingLeft) * 2) / px)), old = draw === letters ? [...b.querySelectorAll('i')] : []; let on = false;
    b.innerHTML = lines.map((t) => { const s = (on ? '*' : '') + t; if (t.split('*').length % 2 === 0) on = !on; return `<b class="ln">${draw(on ? s.trimEnd() + '* ' : s)}</b>`; }).join('');
    b.after?.(); old.length && b.querySelectorAll('i').forEach((i, k) => i.replaceWith(old[k])); // 한 글자씩 나오던 중이면 나온 글자는 그대로 둔다
  };
  b.style.whiteSpace = ''; b.fit(); return b;
}
const inside = () => { const c = getComputedStyle(panel); return Math.min(panel.clientWidth - parseFloat(c.paddingLeft) * 2, 560); };
// 말풍선: 왼쪽 사람은 왼쪽 줄, 오른쪽 사람은 오른쪽 줄. 첫마디가 얼굴 바로 위에 뜨고 다음 말은 그 위로 쌓인다
// 사이는 꼬리가 들어갈 만큼 벌린다. 자리가 모자라면 글씨를 조금씩 줄인다. 한 말은 지우지 않는다
const FLOOR = .336, WAYS = [1, .95, .9, .85, .8, .75, .7];
// 아래에서부터 쌓고 제일 높은 자리를 돌려준다. gap은 꼬리가 쓸 수 있는 틈(px)
function pile(col) { let y = $('#scene').offsetHeight * FLOOR; col.forEach((b, k) => { const g = parseFloat(getComputedStyle(b).fontSize) * .95; b.style.top = (y -= b.offsetHeight) + 'px'; if (k) b.dataset.gap = g; y -= g; if (k === col.length - 1) y += g; }); return y; }
function stack() {
  const all = [...said.children].filter((b) => b.at), cols = [0, 1].map((c) => all.filter((b) => +b.dataset.side === c));
  for (const small of WAYS) { said.style.setProperty('--small', small); all.forEach((b) => b.fit()); if (Math.min(...cols.map(pile)) >= (full() ? 12 - $('#talks').offsetTop : 5)) return; }
}
// 앞사람들 말은 처음부터 자리를 다 잡아 두고 하나씩 나타나게 한다. 한 번 뜬 말풍선은 밀리지도 줄지도 않는다
const make = (who, text, cls) => { const b = document.createElement('span'); b.className = cls; b.dataset.side = who > 2 ? 1 : 0; said.append(b); return fold(b, text, () => full() ? 18 : 12, () => said.offsetWidth * (cls === 'yet' ? .48 : .74)); };
const across = (b, x, lo, hi) => { const w = b.offsetWidth / $('#scene').offsetWidth * 50; b.style.left = Math.min(hi - w, Math.max(lo + w, x)) + '%'; };
function lay(lines) {
  const all = lines.map(([who, , text]) => { const b = make(who, text, 'yet'); b.who = who; b.at = () => tail(b, who); return b; }); spread(all); return all;
}
const spread = (all) => { stack(); for (const b of all) { const [x] = AT[b.who]; b.dataset.side > 0 ? across(b, x, 50.6, 99) : across(b, x, 1, 49.4); } };
// 창 크기가 바뀌면 떠 있는 말을 모두 새 크기로 다시 접고 다시 놓는다
let size = '', due = 0, shout; // shout: 끝까지 버틴 화면에서 머리 위로 외치는 말
function settle() {
  const now = stage.offsetWidth + (full() ? ' ' + stage.offsetHeight : ''); if (now === size) return; size = now; // 폰은 주소줄이 접힐 때도 불린다. 폭이 그대로면 그대로 둔다
  for (const b of document.querySelectorAll('#panel *,#caught *')) b.fit?.();
  const all = [...said.children], talk = all.filter((b) => b.at); if (talk.length) { spread(talk); for (const b of talk) if (b.className !== 'yet') b.at(); }
  for (const b of all) b.put?.(); if (shout && at() === 'end') { said.replaceChildren(); cry(...shout); } const box = $('#picks.help'); if (box) box.style.minHeight = '';
}
addEventListener('resize', () => { cancelAnimationFrame(due); due = requestAnimationFrame(settle); });
// 꼬리는 말한 사람 쪽으로 짧게 뻗기만 한다. 머리까지 이으면 바늘처럼 길어진다. 상자 테두리를 하얗게 덮고 옆선만 그어 한 덩어리로 보이게 한다
function tail(b, who, up = false) {
  const box = $('#scene'), cs = getComputedStyle(b), fs = parseFloat(cs.fontSize), e = parseFloat(cs.borderLeftWidth), w = b.offsetWidth, hi = b.offsetHeight, r = parseFloat(cs.borderTopLeftRadius) + fs * .5;
  const to = TIP[who][0] / 1024 * box.offsetWidth - (parseFloat(b.style.left) / 100 * box.offsetWidth - w / 2), x = Math.max(r, Math.min(w - r, to)), far = up ? Infinity : TIP[who][1] / 1536 * box.offsetHeight - b.offsetTop - hi;
  const len = Math.min(fs * (up ? .85 : 1.2), Math.max(fs * .7, far * .8), b.dataset.gap ? b.dataset.gap - e / 2 - 2 : Infinity), dx = Math.max(-fs * .7, Math.min(fs * .7, (to - x) * .5 + (x - w / 2) * .12)), k = fs * .52, d = up ? -1 : 1, y0 = up ? e / 2 : hi - e / 2, y = (v) => (y0 + v * d).toFixed(1), n = (v) => v.toFixed(1);
  const side = `L${n(x - k)} ${y(0)}Q${n(x - k * .45 + dx * .3)} ${y(len * .5)} ${n(x + dx)} ${y(len)}Q${n(x + k * .6 + dx * .5)} ${y(len * .5)} ${n(x + k)} ${y(0)}`;
  $('.tip', b)?.remove(); b.insertAdjacentHTML('beforeend', `<svg class="tip" aria-hidden="true" style="left:${-e}px;top:${-e}px" width="${w}" height="${hi}"><path d="M${n(x - k)} ${y(-e)}${side}L${n(x + k)} ${y(-e)}" fill="#fff"/><path d="M${side.slice(1)}" fill="none" stroke="#0a0a0a" stroke-width="${e}" stroke-linejoin="round" stroke-linecap="round"/></svg>`);
}
async function speak(who, b) {
  const text = b.textContent; b.className = ''; tail(b, who); G.talk(who); S.talk(who, text.length); if (Math.random() < .5 && doubt < 3) S.laugh(1); await wait(650 + text.length * 48); G.talk(-1); 
}
// 내 말에 붙는 한마디는 얼굴 아래 빈 탁자에 띄운다. re는 그 사람 쪽에, low는 가운데 검게
function bubble(who, text, cls) { said.querySelectorAll('.re,.low').forEach((b) => b.remove()); const b = make(who, text, cls), put = () => { b.style.top = '61%'; if (cls === 're') { full() ? across(b, who > 2 ? 99 : 1, -30, 130) : across(b, who > 2 ? 72 : 28, 3, 97); tail(b, who, true); } else b.style.left = '50%'; if (b.over?.isConnected) lift(b, b.over); }; put(); b.put = () => { b.fit(); put(); }; return b; }
// 짧은 폰에서는 아래 글자와 겹치는 만큼만 올린다
const lift = (b, e) => { const y = e.getBoundingClientRect(), at = said.getBoundingClientRect(), d = at.top + b.offsetTop + b.offsetHeight + 6 - y.top; if (d > 0 && y.left < at.left + b.offsetLeft + b.offsetWidth / 2 + 4) b.style.top = b.offsetTop - d + 'px'; };
const TURN = [3, 1, 4, 2, 0, 5]; // 고개가 돌아오는 순서
// 자리마다 나온 이름과 고른 이름을 모아 뒀다가 판이 끝나거나 나갈 때 한 번만, 누구인지 없이 보낸다(worker/pick.mjs). 연습과 점검은 안 센다
let picks = []; const count = (end) => { const d = JSON.stringify({ end, picks }), any = picks.length; picks = []; try { if (any && FAST === 1 && !/^(localhost|127\.)/.test(location.hostname)) navigator.sendBeacon(new URL('pick', $('script[src*="app.js"]').src), d); } catch {} };
addEventListener('pagehide', () => count(-1));
// 한 자리. 고른 말 {k 번호, text}를 돌려준다. 못 고르면 k가 -1, 삼켜서 넘어가면 글자
let fresh = true; // 「AI라면 뭐라고 할까?」는 처음 한 판에만 띄운다. 다시 하기부터는 안 보인다
async function sit(r, n, first, bag) {
  reset(); at('play'); panel.innerHTML = ''; S.room(); S.laugh(3 - (doubt >> 1)); await wait(500);
  const heard = shuffle(r.lines, Math.random).slice(-HEAR[n]), last = store.get('last') ?? {};
  for (const [k, b] of lay(heard).entries()) await speak(heard[k][0], b);
  const left = hand(r, n, Math.random, heard, last[r.id]); store.set('last', { ...last, [r.id]: [...(last[r.id] ?? []), ...left.map((x) => x.key)].slice(-24) });
  const k = await choose(r, left, first ? 0 : SECS[n], bag, true, !n && fresh); fresh = false; picks.push([r.id, left.map((x) => x.key), left.findIndex((x) => x.k === k.k), k.k === 0 ? 1 : 0, k.gone ? 1 : 0]); const g = left.find((x) => !x.k), l = g.other && r.lines.find((x) => x[1] === g.key); return { ...k, good: [g.key, l ? l[3] : r.n[0], l ? l[5] : r.h[0]] }; // good: 그 자리에 나온 맞는 말의 이름, 몇 곳, 어느 AI
}
// 셋 중에 하나. "AI야 도와줘"(한 판에 한 번)를 누르면 틀린 말 둘이 지워지고, 원래 질문과 AI의 답이 그 자리에 뜬다
// 차례로 올라온다: 앞자리 사람이 나를 부르고(call), 첫 자리에서는 내 생각이 뜨고(hint), 그다음 고를 말. 재는 시간은 고를 말이 나온 때부터
async function choose(r, ks, secs, bag, call, hint) {
  const me = run, HINT = 'AI라면 뭐라고 할까?', who = r.id % 2 ? 5 : 0;
  panel.innerHTML = `<h2 class="wait">${HINT}</h2><div id="picks" class="wait">${ks.map(({ k, text }) => `<button class="yel" data-k="${k}">${h(text)}</button>`).join('')}</div>${'drop' in bag ? `<button id="drop" class="wait${bag.drop ? '' : ' used'}">AI야 도와줘</button>` : ''}`;
  const head = $('h2', panel);
  if (call) { const t = PLACES[here].ask; { const b = bubble(who, t, 're'); b.over = head; lift(b, head); } G.talk(who); S.talk(who, t.length); await wait((hint ? 650 : 450) + t.length * 45); G.talk(-1); }
  if (hint) { head.className = 'up'; await wait(call ? 1100 : 500); }
  $('#picks').className = ''; $('#drop:not(.used)')?.classList.remove('wait'); // 쓴 뒤에도 자리는 비워 둔다. 없애면 짧은 폰에서 고를 말이 소리 단추까지 내려온다
  return new Promise((done, no) => {
    const T = []; let gone = false; const stop = (k) => { T.forEach(clearTimeout); panel.onclick = null; said.querySelector('.re')?.remove(); me === run ? done({ k: -1, text: '……', ...ks.find((x) => x.k === k), gone }) : no('그만'); };
    panel.onclick = (e) => { const b = e.target.closest('[data-k]:not(.gone)'); if (b) return stop(+b.dataset.k); const d = e.target.closest('#drop'); if (!d || gone) return; bag.drop = false; gone = true; T.forEach(clearTimeout); d.classList.add('wait'); help(r, ks).catch(() => {}); };
    // 늦을수록 웃던 고개가 하나씩 돌아온다
    if (secs) { const ms = secs * 1000 / FAST; TURN.forEach((s, k) => T.push(setTimeout(() => { S.turn(k); G.turn(s, FAST); }, ms * (.45 + .5 * k / TURN.length)))); T.push(setTimeout(() => stop(-1), ms)); }
  });
}
async function help(r, ks) {
  const me = run, box = $('#picks'), good = ks.find((x) => !x.k), btn = $('[data-k="0"]', box), on = () => me === run && btn.isConnected; box.style.minHeight = box.offsetHeight + 'px'; S.gulp();
  for (const b of box.children) if (b !== btn) { b.disabled = true; b.classList.add('gone'); }
  await wait(520); if (!on()) return; const was = btn.getBoundingClientRect(); [...box.children].forEach((b) => b !== btn && b.remove()); box.classList.add('help');
  btn.insertAdjacentHTML('beforebegin', `<p class="typed" aria-label="${h(r.q)}"></p><p class="ans"><b>AI</b><span>${h(good.key)}</span></p>`); const q = $('.typed', box), a = $('.ans', box); fold(q, r.q, () => 16, () => box.clientWidth * (getComputedStyle(box).gridTemplateColumns.includes(' ') ? .28 : .8), letters);
  const now = btn.getBoundingClientRect(); btn.style.animation = 'none'; btn.animate([{ transform: `translate(${was.left - now.left}px,${was.top - now.top}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,1.2,.5,1)' }); await wait(260);
  for (const i of q.querySelectorAll('i')) { if (!on()) return; i.className = 'on'; await wait(32); }
  await wait(250); a.classList.add('dots'); await wait(850); if (!on()) return; a.className = 'ans say'; S.talk(3, 4); await wait(260); btn.style.animation = ''; btn.classList.add('lit');
}
// 글자는 처음부터 다 깔아 두고 하나씩 보이게 한다. 뒤에 나올 문항(과 연습의 속말) 자리도 미리 잡아 둬서 먼저 뜬 말이 안 밀린다
const letters = (t) => [...t].map((c) => `<i>${h(c)}</i>`).join(''), slot = (r, note) => `<p class="typed wait" aria-label="${h(r.q)}"></p>${note ? '<p class="think wait"></p>' : ''}`, fill = (r, note) => { fold($('.typed', panel), r.q, () => 13, inside, letters); if (note) fold($('.think', panel), note, () => 15, inside, pen); };
// 내 말은 내 입으로 하듯 한 글자씩 나온다
async function mine(text, r, note) {
  panel.innerHTML = `<div id="mine" aria-label="${h(text)}"></div>${slot(r, note)}`; fold($('#mine'), text, () => full() ? 24 : note && stage.offsetHeight < stage.offsetWidth * 1.9 ? 16 : 13, inside, letters); fill(r, note); /* 연습은 속말까지 있어 짧은 폰에서는 되도록 한 줄 */ const all = [...$('#mine').querySelectorAll('i')]; S.me();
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
async function meh(r, k) {
  G.talk(-1); chill(.4); pace = 1; await wait(450); for (const [n, s] of TURN.slice(0, doubt).entries()) { if (n) await wait(680); S.turn(n); G.turn(s, FAST); }
  vig.style.transition = 'opacity 1.5s'; vig.style.opacity = .25; pace = 1; await wait(800); const who = TURN[Math.max(0, doubt - 1)], re = k === 1 ? r.re[1] : any(SOFT);
  await tell(r, () => { bubble(who, re, 're'); S.talk(who, 3); }, re.length);
}
let told = []; const odd = () => { const all = ODD[doubt < 3 ? 0 : doubt < 5 ? 1 : 2], left = all.filter((x) => !told.includes(x)), x = any(left.length ? left : all); told.push(x); return x; };
// 헛다리: 웃음이 뚝 끊기고, 한 명씩 고개를 돌린다
// 고개는 한 명씩 고른 박자로 돌아온다. 넷이 넘으면 마지막 사람만 한 박자 늦다
async function frozen(r, k) {
  pace = 1; // 얼어붙는 순간은 서두르지 않는다
  S.drop(); stage.classList.add('still'); G.talk(-1); G.hold(); chill(.62); await wait(k < 0 ? 400 : 800);
  cam.style.transition = 'transform 4.5s cubic-bezier(.3,0,.4,1)'; cam.style.transform = 'scale(1.07)'; // 얼굴만 다가온다
  vig.style.transition = 'opacity 3s'; vig.style.opacity = .85;
  const left = TURN.slice(0, doubt < FULL ? doubt : 6).filter((s) => !G.turned(s)); for (let n = 0; n < left.length; n++) { S.turn(n); G.turn(left[n], FAST); await wait(n === left.length - 2 && n > 1 ? 1150 : 760); }
  await wait(600); const re = k < 0 ? '……왜 대답이 없으세요?' : k > 2 ? odd() : r.re[2];
  await tell(r, () => { bubble(5, re, 'low'); S.talk(5, 4); }, re.length + 8);
}
async function blink(mid) { lids.className = 'shut'; await wait(340); await mid(); lids.className = ''; await wait(260); }
async function place(k, word = '또 졸았다') { await blink(async () => { at('play'); reset(); panel.innerHTML = ''; const p = $('#place'); p.innerHTML = `<small>${word}</small>${PLACES[k].name}`; p.hidden = false; lids.className = ''; await Promise.all([enter(k), wait(1150)]); lids.className = 'shut'; await wait(300); p.hidden = true; }); }
// 다 쳐다봤다. 여기 여섯은 전부 AI고, 사람은 나뿐이었다
async function shown(slips, nth) {
  // 얼굴 그림이 다 준비된 뒤에 바꾼다. 먼저 바꾸면 그림 자리가 비어 글자가 위에 비친다
  const p = PLACES[here], face = new Image(); face.alt = '여섯 사람이 얼굴을 들이밀고 나를 쳐다본다'; face.src = `pic/${p.key}-stare${full() ? '-wide' : ''}.webp`; await Promise.race([face.decode().catch(() => {}), wait(1500)]);
  at('caught'); S.slam(); soon(next); const { r, k } = slips.at(-1); // 방금 한 말
  caught.innerHTML = `<div class="talk"><div class="word">너, 인간이지?</div><p class="nth late" style="animation-delay:.55s">${nth}번째 말에서 들킴</p><p class="ask late" style="animation-delay:.9s">${k < 0 ? '……' : `“${h(r.me[k])}”`}</p><div class="act late" style="animation-delay:1.5s"><button class="yel" id="send">친구도 앉혀 보기</button><div class="two"><button class="line" id="why">왜 들켰지?</button><button class="line" id="again">다시 하기</button></div><p class="src">${GEN(r.slug)}<a class="made" href="#made">만든 이야기</a></p></div></div>`;
  caught.prepend(face); caught.hidden = false; { const e = $('.ask', caught); fold(e, e.textContent, () => 99, () => e.parentElement.clientWidth - 32); } stage.classList.add('shake'); setTimeout(() => stage.classList.remove('shake'), 320); const pk = here;
  $('#send').onclick = () => send(r, k, nth); $('#again').onclick = () => play(); $('#why').onclick = () => why(slips);
}
// 끝난 뒤에만 까닭을 보여 준다: 노려보는 얼굴 밑에서 틀린 말 하나에 카드 한 장씩 넘긴다
const SAID = ['아무도 안', '하나만', '둘이', '셋이', '넷이', '다섯이', '여섯이 다'], GEN = (slug) => `출처: <a href="https://www.genrank.com/ko-kr/q/${slug}" target="_blank" rel="noopener">GenRank.com</a>, ${data.week.replaceAll('-', '.')} 주`;
// 그 이름을 꼽은 AI가 실제로 한 답 한 줄. 마땅한 문장이 없으면 지금처럼 AI 이름만 적는다
const real = (x) => x && `<small class="real">${`“${x[1]}”`.split(' ').map((w) => `<em>${h(w)}</em>`).join(' ')} <i>${AI[x[0]]}</i></small>`;
function why(slips) {
  const talk = $('.talk', caught), was = [...talk.childNodes], side = (c, who, name, n) => `<span class="${c}"><i>${who}</i><p>${h(name)}</p><b>${n}</b></span>`; was.forEach((e) => e.classList?.remove('late'));
  talk.innerHTML = `<h2>왜 들켰지?</h2><div class="hist why" tabindex="0" role="group" aria-label="틀린 말">${slips.map(({ r, k, good: [name, many, who] }) => `<article><small>${h(r.q)}</small><div>${side('me', '내가 한 말', k < 0 ? '……' : r.pick[k], k < 0 ? '대답을 못 했다' : SAID[r.n[k]] + ' 말했다')}${side('ai', 'AI가 한 말', name, SAID[many] + ' 말했다')}</div>${real(r.say?.[name]) ?? (who.length < 6 ? `<small>${[...who].map((c) => AI[c]).join(', ')}</small>` : '')}</article>`).join('')}</div>${slips.length > 1 ? `<div class="dots" aria-hidden="true">${'<i></i>'.repeat(slips.length)}</div>` : ''}<div class="act"><button class="yel">다시 하기</button><button class="quiet">돌아가기</button><p class="src"></p></div>`;
  deck(talk, (i) => { $('.src', talk).innerHTML = GEN(slips[i].r.slug) + '. 게임 속 대사는 지어낸 것'; });
  $('.yel', talk).onclick = () => play(); $('.quiet', talk).onclick = () => { talk.replaceChildren(...was); $('.ask', talk)?.fit?.(); };
}
// 카드를 옆으로 넘긴다. 멈춘 카드가 바뀔 때마다 on(차례)
function deck(root, on) {
  const hist = $('.hist', root), cards = [...hist.children], dots = [...root.querySelectorAll('.dots i')], step = () => (cards[1]?.offsetLeft ?? 1) - cards[0].offsetLeft || 1, idx = () => Math.max(0, Math.min(cards.length - 1, Math.round(hist.scrollLeft / step()))), to = (i) => hist.scrollTo({ left: i * step(), behavior: 'smooth' });
  // PC에서는 옆 카드가 안 보여 누를 데가 없다. 양옆에 화살표를 두고, 카드나 점을 눌러도 넘어가게 한다
  const box = document.createElement('div'), [prev, next] = [[-1, '이전', 'M15 4 7 12l8 8'], [1, '다음', 'm9 4 8 8-8 8']].map(([d, name, path]) => { const b = document.createElement('button'); b.className = d < 0 ? 'prev' : 'next'; b.setAttribute('aria-label', name); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; b.onclick = () => to(Math.max(0, Math.min(cards.length - 1, idx() + d))); return b; });
  box.className = 'deck'; hist.replaceWith(box); box.append(hist, prev, next); dots.forEach((d, i) => (d.onclick = () => to(i)));
  let now = -1, t; const mark = () => { const n = idx(); dots.forEach((d, i) => (d.className = i === n ? 'on' : '')); prev.hidden = n < 1; next.hidden = n > cards.length - 2; }, show = () => { const i = idx(); if (i === now || !hist.isConnected) return; now = i; on(i, () => now === i && hist.isConnected); };
  hist.onscroll = () => { mark(); clearTimeout(t); t = setTimeout(show, 90); };
  hist.onclick = (e) => { const i = cards.indexOf(e.target.closest('article')); if (i >= 0) to(full() && i === idx() ? Math.min(i + 1, cards.length - 1) : i); }; hist.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); to(Math.max(0, Math.min(cards.length - 1, idx() + d))); } };
  mark(); show();
}
// 만든 이야기: 졸 때처럼 눈이 감기고, 영화가 끝날 때처럼 글이 올라와 한 화면에 멈춘다. 아무 데나 누르면 돌아온다
const WHO = [['기획', '사람'], ['대사 초안, 코드, 소리', 'Claude'], ['그림', 'Codex'], ['글꼴', 'Noto Sans KR'], ['자료', `GenRank.com, ${data.week.replaceAll('-', '.')} 주`]];
stage.addEventListener('click', (e) => { if (e.target.closest('.made')) { e.preventDefault(); credit(); } });
async function credit() {
  if (lids.className || $('#credit')) return; const end = at() === 'end', shut = (f) => blink(async () => f()), c = document.createElement('div'); c.id = 'credit';
  const cafe = R.find((r) => r.t === '싸고 맛있는 커피집'), many = (x) => cafe?.n[cafe.pick.indexOf(x)], told = many('메가커피') === 6 && many('이디야') === 0; // 새 주에 답이 바뀌면 커피 얘기는 뺀다
  c.innerHTML = `<div><img src="pic/title.webp" alt="AI 하는 말 뻔하지">${told ? '<p>AI 여섯한테<br>싸고 맛있는 커피를 물었다.</p><p><b>메가커피</b>는 여섯이 다 말했고<br><b>이디야</b>는 아무도 안 말했다.</p>' : '<p>AI 여섯한테<br>이것저것 물어봤더니<br>같은 이름이 자꾸 나왔다.</p>'}<p>그럼 저 사이에 끼어 앉아도<br>안 들킬 수 있을까?</p><p class="cast"><i>나온 이들</i>${AI.slice(0, 3).join(', ')}<br>${AI.slice(3, 5).join(', ')}<br>${AI[5]}, 그리고 인간 한 명</p><dl>${WHO.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><small>이름은 AI가 실제로 한 답, 대사는 지어낸 것</small></div><button>돌아가기</button>`;
  c.onclick = () => { c.onclick = null; if (!end) S.quiet(); shut(() => c.remove()); };
  await shut(() => { stage.append(c); S.music(); $('button', c).focus({ preventScroll: true }); });
}
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.className = 'on'; setTimeout(() => (e.className = ''), 1800); };
const HOME = location.origin + location.pathname; // 보내는 주소는 늘 대문. 질문 쪽을 보내면 미리보기에 답이 다 보인다
const send = (r, k, nth) => give(`AI 여섯 사이에 끼었다가 ${nth}번째 말에서 들켰다.${k < 0 ? ' 대답을 못 했다.' : ` “${r.me[k]}”`} 너는?`, HOME);
async function give(text, url) { try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(`${text}\n${url}`); toast('복사했어요. 친구한테 붙여 넣으세요.'); } catch (e) { if (e.name !== 'AbortError') toast('복사가 안 됐어요.'); } }
// 끝까지 버티면 내가 한 말을 카드로 넘겨 본다. 넘기면 그 말을 했던 자리로 바뀌고, 똑같이 말한 AI가 머리 위로 외친다
const MANY = ['아무도 안', '하나만 똑같이', '둘이 똑같이', '셋이 똑같이', '넷이 똑같이', '다섯이 똑같이'];
const same = ({ name, hit }) => (!name ? '대답을 못 했다' : hit.length > 5 ? '여섯 AI가 다 똑같이 말했다' : `여섯 AI 중 ${MANY[hit.length]} 말했다`);
function cry(hit, text) {
  const all = [...hit].map((c, n) => { const b = document.createElement('span'), room = said.offsetWidth * .47; b.className = 'cry'; b.textContent = text; b.dataset.who = c; b.style.animationDelay = n * 70 + 'ms'; said.append(b); if (b.offsetWidth > room) b.style.fontSize = parseFloat(getComputedStyle(b).fontSize) * room / b.offsetWidth + 'px'; return b; });
  const both = () => Math.min(pile(all.filter((b) => b.dataset.who < 3)), pile(all.filter((b) => b.dataset.who > 2).reverse())), size = all.map((b) => parseFloat(getComputedStyle(b).fontSize));
  both(); if (full()) for (const x of [1, .88, .76, .66]) { all.forEach((b, n) => (b.style.fontSize = size[n] * x + 'px')); if (both() >= 12 - $('#talks').offsetTop) break; } // 낮은 창에서는 맨 위가 안 잘리게 줄인다
  for (const b of all) { const who = +b.dataset.who, x = [16, 23, 33, 67, 77, 84][who]; who > 2 ? across(b, x, 50.6, 99) : across(b, x, 1, 49.4); tail(b, who); }
}
async function out(log) {
  at('end'); doubt = 0; base(next); reset(); S.music(); S.laugh(6);
  panel.innerHTML = `<p class="ask">끝까지 안 들켰다</p><div class="hist" tabindex="0" role="group" aria-label="내가 한 말">${log.map((l) => `<article><small>${h(l.r.q)}</small><p>${h(l.text)}</p><b>${same(l)}</b></article>`).join('')}</div><div class="dots" aria-hidden="true">${'<i></i>'.repeat(log.length)}</div><button class="yel" id="send">친구도 앉혀 보기</button><button class="quiet" id="again">다시 하기</button><p class="src">출처: <a target="_blank" rel="noopener">GenRank.com</a>, ${data.week.replaceAll('-', '.')} 주<a class="made" href="#made">만든 이야기</a></p>`;
  for (const e of panel.querySelectorAll('.hist p,.hist small')) fold(e, e.textContent, () => 99, () => e.parentElement.clientWidth - 20);
  $('#again').onclick = () => play(); $('#send').onclick = () => give('AI 여섯 사이에서 인간인 거 끝까지 안 들켰다. AI 하는 말 뻔하지.', HOME);
  deck(panel, async (i, still) => { const l = log[i]; said.replaceChildren(); shout = null; $('.src a').href = 'https://www.genrank.com/ko-kr/q/' + l.r.slug; if (here !== l.place) await enter(l.place); if (!still()) return; shout = [l.hit, l.name + '!']; cry(...shout); if (l.hit) S.laugh(Math.ceil(l.hit.length / 2)); });
}
// 본 얘기를 본 차례대로 적어 둔다
const been = (l) => { const ids = l.map((x) => x.id); store.set('seen', [...(store.get('seen') ?? []).filter((x) => !ids.includes(x)), ...ids]); };
async function play(one) {
  run++; S.wake(); S.quiet(); caught.hidden = true; $('#place').hidden = true; if (location.search && !one) history.replaceState(null, '', FAST > 1 ? '?빨리=' + FAST : location.pathname);
  const seen = store.get('seen') ?? [], slips = [], log = [], bag = { drop: true }; let streak = 0; doubt = 0; picks = [];
  // 질문 모음에서 왔으면 그 얘기부터 앉는다
  const list = deal(R, Math.random, one ? [...seen, one.r.id] : seen); if (one) list.splice(0, 1, one.r);
  const from = one ? one.p : next; next = lot();
  try {
    for (let n = 0; n < list.length; n++) {
      const pk = (from + (n >> 1)) % PLACES.length, r = list[n]; pace = RULE.pace(n);
      if (n === 0) { await place(pk, '깜빡 졸았다'); } else if (!(n % 2)) await place(pk);
      const did = await sit(r, n, n === 0 && (!store.get('done') || !!one), bag);
      const k = did.k, c = COST(r, k, n);
      [doubt, streak] = RULE.next(doubt, streak, c, n); if (k) slips.push({ r, k, good: did.good }); log.push({ r, text: did.text, name: did.key, place: here, hit: did.other ? r.lines.find((l) => l[1] === did.key)[5] : r.h[k] ?? '' }); // 두 번 이어서 잘 넘기면 한 사람이 고개를 돌린다
      await mine(did.text, r); store.set('done', 1); been(list.slice(0, n + 1));
      if (k === 0) await passed(r, did.other); else if (c === 1 && doubt < FULL) await meh(r, k); else await frozen(r, k);
      if (doubt >= FULL) { count(n + 1); return await shown(slips, n + 1); }
    }
    count(0);
    await out(log);
  } catch (e) { if (e !== '그만') throw e; }
}
// 연습 한 번: 설명 대신 쉬운 자리에서 티를 한 번 내 보고 한 번 넘겨 본다. 속으로 하는 말만 짧게 붙는다
// *낱말*에는 형광펜이 그어진다
const eun = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? '은' : '는'); };
const pen = (t) => h(t).replace(/\*(.+?)\*/g, '<u>$1</u>');
async function think(text) { const kept = $('.think.wait'); if (kept) kept.classList.remove('wait'); else { $('.think')?.remove(); const p = document.createElement('p'); p.className = 'think'; panel.append(p); fold(p, text, () => 15, inside, pen); } await wait(350); await Promise.race([wait(1000 + text.length * 70), tap()]); }
async function practice() {
  run++; S.wake(); S.quiet(); told = []; doubt = 0; pace = 1; const r = R.find((x) => x.q.includes('배달 서비스')) ?? R.find((x) => !x.lv && x.n[0] > 4) ?? R[0];
  let left = shuffle([0, 3].map((k) => ({ k, text: r.me[k] })), Math.random);
  try {
    await place(0, '깜빡 졸았다'); S.room(); S.laugh(3); await wait(500);
    for (const [k, b] of lay(r.lines.slice(0, 3)).entries()) await speak(r.lines[k][0], b);
    // 무엇을 듣고 알아챘는지: 들은 이름에 줄이 그어진다
    r.lines.slice(0, 3).forEach(([, name, line], k) => { const b = said.children[k]; if (line.includes(name)) { b.after = () => b.querySelectorAll('.ln').forEach((l) => (l.innerHTML = l.innerHTML.replace(h(name), (x) => `<u>${x}</u>`))); b.after(); b.style.setProperty('--d', k * .28 + 's'); } });
    await wait(1000); await think(`아, *${r.t}* 얘기구나.`); let call = true;
    while (left.length) {
      const { k, text } = await choose(r, left, 0, {}, call, true); call = false; left = left.filter((x) => x.k !== k); const note = k ? `${eun(r.pick[k])} *AI가 안 하는 말*이구나. 다들 쳐다본다.` : `${eun(r.pick[0])} *AI들이 ${r.n[0] > 5 ? '다' : '자주'} 하는 말*이구나. 자연스러웠다.`; await mine(text, r, note);
      if (k) { doubt = 2; await frozen(r, k); } else await passed(r);
      await think(note);
      if (!left.length) break;
      stage.classList.remove('still'); cam.style.cssText = vig.style.cssText = said.style.cssText = ''; [...said.children].slice(3).forEach((b) => b.remove()); stare(); panel.innerHTML = ''; S.room();
      await think(k ? '이번엔 *AI가 할 법한 말*을 해 보자.' : '이번엔 *AI가 안 할 말*을 해 볼까?');
    }
    doubt = 0; reset(); panel.innerHTML = '<p class="think">자꾸 틀리면 <u>들킨다.</u><br>오래 고민해도 <u>의심받는다.</u><br>헷갈리면 <u>AI야 도와줘.</u></p><button class="yel" id="real">시작하기</button>'; $('#real').onclick = () => play();
  } catch (e) { if (e !== '그만') throw e; }
}
$('#try').onclick = practice;
if (FAST > 1) window.probe = { cry, lift, PLACES, speak, tail, fold, inside, letters, ODD, SOFT, SAME, bubble, reset, R, lay, mine, passed, meh, frozen, at, pen, think, doubt: (v) => (doubt = v), go: () => { run++; } }; // 점검용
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
  const ready = () => { subs.forEach((b) => (b.style.animationDelay = '')); stage.classList.add('now'); go.disabled = false; go.onclick = () => play(); };
  for (const t of [2, 3.9]) { await till(t0, t); if (!first()) return; S.laugh(3); }
  await till(t0, SAY[2]); if (!first()) return; S.drop(); G.hold(); stared(t0); await till(t0, LOOK[5] + .7); ready();
}
const start = (e) => { if (!e.target.closest('#opt, .src a')) begin(); };
const P = new URLSearchParams(location.search), sent = R.find((r) => r.id === +P.get('r'));
// 첫 그림과 제목이 다 온 뒤에 로딩 화면을 걷는다. PC 그림은 머리가 따로라 머리까지 기다린다. 그 전에 누른 것은 시작으로 치지 않는다
const open = () => { const l = $('#load'); l.classList.add('off'); setTimeout(() => l.remove(), 300); };
if (sent) { const p = PLACES[+P.get('p')] ? +P.get('p') : 0; enter(p).then(open); stage.classList.add('in', 'now'); stared(performance.now(), 4); go.textContent = '눈치껏 끼어들기'; go.onclick = () => play({ r: sent, p }); } else { const sat = enter(0); Promise.all([full() && sat, ...[$('#bg'), $('h1 img')].map(came)]).then(() => { open(); stage.addEventListener('click', start); }); if (P.get('r')) toast('이번 주에는 빠진 얘기예요. 새 자리에 앉으세요.'); }
$('#bg').decode().catch(() => {}).then(() => setTimeout(() => (window.requestIdleCallback ?? setTimeout)(S.warm), 500));
// 첫 화면 아래 칸: 오늘의 질문에 떠오르는 이름을 적으면 AI 여섯의 실제 답에서 찾아 준다. 낱말로 다른 질문을 고를 수 있다
if ($('#more')) {
  const you = $('#more .you'), f = $('#find'), w = f.elements.w, ul = $('#found'), plain = ul.innerHTML, home = new URL('.', $('script[src*="app.js"]').src), smooth = (e) => e.scrollIntoView({ behavior: 'smooth' });
  const sit = (r, label) => { you.innerHTML = question(r, data.week, label); const form = $('#ask'), told = $('#told'); let n = 0;
    form.onsubmit = async (e) => { e.preventDefault(); const word = form.elements.w.value.trim(), me = ++n; if (!word) return form.elements.w.focus(); form.elements.w.blur(); told.innerHTML = '<p class="wait2">AI들 답을 뒤지는 중……</p>'; let got, why;
      try { const a = await fetch(new URL('ask?' + new URLSearchParams({ q: r.slug, w: word }), home), { signal: AbortSignal.timeout(8000) }), b = await a.json(); if (a.ok) got = b; else if (a.status === 400) why = b.error; } catch {}
      if (me !== n) return; got ??= why ? null : local(r, word); told.innerHTML = got ? verdict(r, word, got) : `<p class="wait2">${why ?? '지금은 답을 못 꺼냈어요. 잠시 뒤에 다시 말해 주세요.'}</p>`; if (got?.week) $('.src', you).outerHTML = src(r, got.week); const o = $('.other', told); if (o) o.onclick = (e) => { e.preventDefault(); smooth(f); w.focus({ preventScroll: true }); }; }; };
  const look = () => { const got = find(R, w.value); ul.innerHTML = !w.value.trim() ? plain : got.length ? got.slice(0, 8).map(row).join('') : '<li class="no">그 얘기는 아직 없어요. 다른 낱말로 찾아보세요.</li>'; };
  w.oninput = look; f.onsubmit = (e) => { e.preventDefault(); look(); }; ul.onclick = (e) => { const a = e.target.closest('[data-q]'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); sit(R.find((r) => r.slug === a.dataset.q), '고른 질문'); smooth($('#more')); };
  $('#down').onclick = (e) => { e.preventDefault(); smooth($('#more')); }; sit(today(R));
}
$('#snd').onclick = (e) => { const b = e.currentTarget, y = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', y); b.setAttribute('aria-label', y ? '소리 끄기' : '소리 켜기'); S.set(y); };
