import data from '../data/rounds.json';
import { AI, AT, ORDER, PLACES, TIP } from './places.mjs';
import * as G from './gaze.mjs';
import * as S from './sound.mjs';
const $ = (s, r = document) => r.querySelector(s), R = data.rounds, stage = $('#stage'), panel = $('#panel'), said = $('#said'), cam = $('#cam'), vig = $('#vig'), lids = $('#lids'), caught = $('#caught');
const h = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const store = { get: (k) => { try { return JSON.parse(localStorage.getItem('mot.' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('mot.' + k, JSON.stringify(v)); } catch {} } };
let run = 0, slow = store.get('slow') ?? false;
const FAST = +new URLSearchParams(location.search).get('빨리') || 1; // 점검용
const wait = (ms, me = run) => new Promise((ok, no) => setTimeout(() => (me === run ? ok() : no('그만')), ms / FAST));
const rng = (s) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
const shuffle = (a, f) => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = (f() * (k + 1)) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
// 열 자리: 쉬운 것 → 헷갈리는 것
const HEAR = [4, 4, 4, 3, 3, 3, 3, 2, 2, 2], TIER = [1, 1, 1, 2, 2, 2, 3, 3, 3, 3];
function deal(f, skip = []) {
  const used = new Set(), topics = new Set(), pool = shuffle(R, f);
  return TIER.map((t) => { const ok = (r, s) => !used.has(r.id) && (s || !skip.includes(r.id)); const r = pool.find((r) => r.tier === t && ok(r)) ?? pool.find((r) => r.tier === t && ok(r, 1)) ?? pool.find((r) => ok(r, 1)) ?? pool[0]; used.add(r.id); return r; });
}
const at = (name) => (name ? (stage.dataset.at = name) : stage.dataset.at);
let here = 0;
const pics = (k) => ['', '-heads', '-stare'].map((x) => { const i = new Image(); i.src = `pic/${PLACES[k].key}${x}.webp`; return i; });
async function enter(k) { here = k; const p = PLACES[k], [bg, hd] = pics(k); $('#bg').src = bg.src; G.seat($('#over'), p.eyes, $('#heads'), hd.src); if (PLACES[k + 1]) pics(k + 1); await Promise.all([bg, hd].map((i) => i.decode().catch(() => {}))); }
function reset() { said.replaceChildren(); G.clear(); cam.style.cssText = ''; vig.style.cssText = ''; stage.classList.remove('still'); G.all(0); }
function bubble(who, text, cls = '') { const b = document.createElement('span'), [x, y] = AT[who]; b.textContent = text; b.className = cls; b.style.cssText = `left:${x}%;top:${y}%`; said.append(b); const w = b.offsetWidth / said.offsetWidth * 50 + 1.5; b.style.left = Math.min(98.5 - w + 1.5, Math.max(w, x)) + '%'; if (!cls) { const s = $('#scene').getBoundingClientRect(), r = b.offsetHeight; G.tail([x * 10.24, y * 15.36 + r / s.height * 1536], TIP[who]); } return b; }
async function speak(who, text) { G.talk(who); bubble(who, text); S.talk(who, text.length); if (Math.random() < .5) S.laugh(1); await wait(slow ? 2300 : 750 + text.length * 48); G.talk(-1); G.clear(); }
const TURN = [3, 1, 4, 2, 0, 5]; // 고개가 돌아오는 순서
// 한 자리. 고른 번호(0이 맞는 말)를 돌려준다. 못 고르면 -1
async function sit(r, n, hear, first) {
  reset(); at('play'); panel.innerHTML = ''; S.laugh(3); await wait(500);
  for (const s of ORDER.filter((s) => r.lines[s]).slice(-hear)) await speak(s, r.lines[s]);
  const secs = first || slow ? 0 : [0, 9, 8.5, 8, 7.5, 7, 7, 6.5, 6, 5.5][n];
  panel.innerHTML = `<h2>${PLACES[here].ask}</h2><div id="picks">${shuffle([0, 1, 2], rng(r.id * 97)).map((k) => `<button class="yel" data-k="${k}">${h(r.me[k])}</button>`).join('')}</div>`;
  const me = run;
  return new Promise((done, no) => {
    const T = []; const stop = (k) => { T.forEach(clearTimeout); panel.onclick = null; me === run ? done(k) : no('그만'); };
    panel.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) stop(+b.dataset.k); };
    // 늦을수록 웃음이 줄고 고개가 하나씩 돌아온다. 다 돌아오면 들킨 것
    if (secs) { const ms = secs * 1000 / FAST; TURN.forEach((s, k) => T.push(setTimeout(() => { S.turn(k); G.turn(s, FAST); if (k === 5) T.push(setTimeout(() => stop(-1), 500 / FAST)); }, ms * (.4 + k * .12)))); }
  });
}
async function mine(text) { panel.innerHTML = `<div id="mine">${h(text)}</div>`; S.me(); await wait(text === '……' ? 500 : 900); }
async function passed(r) {
  G.all(0); S.laugh(5); said.replaceChildren(); const who = [0, 5, 4][r.id % 3]; bubble(who, r.ok); G.talk(who); stage.classList.add('haha'); setTimeout(() => stage.classList.remove('haha'), 700);
  panel.innerHTML += `<p class="was">무슨 얘기였냐면</p><p class="ask">${h(r.q)}</p>`;
  await wait(400); await Promise.race([wait(1300 + r.ok.length * 50), tap()]);
}
const tap = () => new Promise((ok) => stage.addEventListener('pointerdown', ok, { once: true }));
// 이상한 말을 했다: 웃음이 뚝 끊기고, 한 명씩 고개를 돌린다
async function frozen(r, k) {
  S.drop(); stage.classList.add('still'); said.replaceChildren(); G.clear(); G.talk(-1); G.hold();
  const left = TURN.filter((s) => !G.turned(s)); await wait(k < 0 ? 300 : 900);
  cam.style.transition = 'transform 4.5s cubic-bezier(.3,0,.4,1)'; cam.style.transform = 'scale(1.07)'; vig.style.transition = 'opacity 3s'; vig.style.opacity = .85;
  for (let n = 0; n < left.length; n++) { S.turn(n); G.turn(left[n], FAST); await wait([620, 480, 360, 260, 180, 180][n]); }
  await wait(500); panel.innerHTML = ''; bubble(5, k < 0 ? '……왜 대답이 없으세요?' : r.no[k - 1], 'low').style.left = '50%'; S.talk(5, 4);
  await Promise.race([wait(2100), tap()]);
}
async function blink(mid) { lids.className = 'shut'; await wait(340); await mid(); lids.className = ''; await wait(260); }
async function place(k) { await blink(async () => { reset(); panel.innerHTML = ''; const p = $('#place'); p.innerHTML = `<small>또 졸았다. 다른 자리다</small>${PLACES[k].name}`; p.hidden = false; lids.className = ''; await Promise.all([enter(k), wait(1150)]); lids.className = 'shut'; await wait(300); p.hidden = true; }); }
async function shown(r, k, n, pk, from) {
  at('caught'); S.slam(); const p = PLACES[pk], x = k < 0 ? '……' : r.pick[k], w = k < 0 ? '……' : r.me[k];
  const v = k < 0 ? '……대답이 없으시네요.' : p.say(r.t, x);
  caught.innerHTML = `<img src="pic/${p.key}-stare.webp" alt="여섯 사람이 얼굴을 들이밀고 나를 쳐다본다"><div class="talk"><div class="word">${h(w)}</div><p class="verdict late" style="animation-delay:.7s">“${h(v)}”</p><p class="was late" style="animation-delay:1.7s">무슨 얘기였냐면</p><p class="ask late" style="animation-delay:1.7s">${h(r.q)}</p>${from ? `<p class="fact late" style="animation-delay:2s">${from}</p>` : ''}<div class="act late" style="animation-delay:2.1s"><button class="yel" id="send">친구도 앉혀 보기</button><button class="line" id="again">다시 하기</button><p class="src"><button id="ask6">다들 뭐라고 했길래?</button> 출처: <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank.com</a></p></div></div>`;
  caught.hidden = false; stage.classList.add('shake'); setTimeout(() => stage.classList.remove('shake'), 320);
  $('#send').onclick = () => send(r, k, pk); $('#again').onclick = () => play(); $('#ask6').onclick = () => who(r);
}
function who(r) { const d = $('#who'); d.innerHTML = `<h2>${h(r.q)}</h2><dl>${AI.map((a, s) => (r.say[s] ? `<dt>${a}</dt><dd>${h(r.say[s])}</dd>` : '')).join('')}</dl><p class="src" style="margin-top:12px">여섯 사람이 꺼낸 이름은 AI가 실제로 한 답이고, 말투는 저희가 붙였습니다. ${data.week.replaceAll('-', '.')} 주에 잰 것. <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank에서 보기</a></p><button class="yel">닫기</button>`; d.showModal(); d.onclick = (e) => { if (e.target === d || e.target.closest('.yel')) d.close(); }; }
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.className = 'on'; setTimeout(() => (e.className = ''), 1800); };
const send = (r, k, pk) => give(`나 ${PLACES[pk].name}에서 무슨 얘긴지 모르고 끼어들었다가 다들 쳐다봤다. 네가 해 봐.`, `${location.origin}${location.pathname}?r=${r.id}&a=${k}&p=${pk}`);
async function give(text, url) { try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(`${text}\n${url}`); toast('복사했어요. 친구한테 붙여 넣으세요.'); } catch (e) { if (e.name !== 'AbortError') toast('복사가 안 됐어요.'); } }
async function out() {
  at('end'); reset(); S.laugh(6);
  panel.innerHTML = '<div id="mine">안 들켰다</div><p class="ask">무슨 얘긴지 하나도 모르고<br>열 번 다 끼어들었다.</p><button class="yel" id="send">친구도 앉혀 보기</button><button class="line" id="again">다시 하기</button><p class="src">출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a></p>';
  $('#again').onclick = () => play(); $('#send').onclick = () => give('무슨 얘긴지도 모르고 열 번 다 끼어들었다. 너도 해 봐.', location.origin + location.pathname);
}
async function play(one) {
  run++; S.wake(); caught.hidden = true; $('#place').hidden = true; if (location.search && !one) history.replaceState(null, '', FAST > 1 ? '?빨리=' + FAST : location.pathname);
  const day = today(), fresh = store.get('day') !== day, seen = store.get('seen') ?? [];
  const list = one ? [one.r] : deal(fresh ? rng(day) : Math.random, seen); store.set('day', day);
  try {
    for (let n = 0; n < list.length; n++) {
      const pk = one ? one.p : n >> 1, r = list[n], first = n === 0 && !store.get('done');
      if (n === 0) await blink(async () => { clearInterval(show); reset(); panel.innerHTML = ''; at('play'); await Promise.all([enter(pk), wait(420)]); }); else if (!(n % 2)) await place(pk);
      S.room(); const k = await sit(r, one ? 1 : n, one ? 4 : HEAR[n], first || !!one);
      await mine(k < 0 ? '……' : r.me[k]); store.set('done', 1);
      if (!one) store.set('seen', [...seen, ...list.slice(0, n + 1).map((x) => x.id)].slice(-Math.floor(R.length * .7)));
      if (k !== 0) { await frozen(r, k); return await shown(r, k, n, pk, one && (one.a === k ? '친구도 똑같이 말했다가 들켰다' : one.a > 0 ? `친구는 “${h(r.pick[one.a])}”라고 했다` : '')); }
      await passed(r);
      if (one) { panel.innerHTML += `<p class="fact">${one.a > 0 ? `친구는 여기서 “${h(r.pick[one.a])}”라고 했다` : '친구는 여기서 말을 못 했다'}</p><button class="yel" id="on">계속 앉아 있기</button>`; $('#on').onclick = () => play(); return; }
    }
    await out();
  } catch (e) { if (e !== '그만') throw e; }
}
// 첫 화면: 웃고 떠들다가 한 명씩 이쪽을 본다
let show; const tease = async () => { for (const s of TURN) { if (at() !== 'first') return; G.turn(s); await new Promise((ok) => setTimeout(ok, 260)); } setTimeout(() => { if (at() === 'first') G.all(0); }, 1900); };
enter(0); show = setInterval(tease, 6500); setTimeout(tease, 1700);
const P = new URLSearchParams(location.search), sent = R.find((r) => r.id === +P.get('r'));
if (sent) { const p = PLACES[+P.get('p')] ? +P.get('p') : 0; enter(p); $('.sub').textContent = `친구가 ${PLACES[p].name}에서 들킨 자리입니다`; $('#go').textContent = '내가 앉아 보기'; $('#go').onclick = () => play({ r: sent, a: +P.get('a'), p }); } else $('#go').onclick = () => play();
$('#snd').onclick = (e) => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); e.target.textContent = v ? '소리 켬' : '소리 끔'; S.set(v); };
$('#slow').setAttribute('aria-pressed', slow); $('#slow').onclick = (e) => { slow = !slow; store.set('slow', slow); e.target.setAttribute('aria-pressed', slow); if (slow) toast('아무리 늦어도 안 쳐다봅니다'); };
