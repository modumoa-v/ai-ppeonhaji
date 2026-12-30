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
const HEAR = [6, 6, 5, 4, 4, 3, 3, 3, 2, 2], TIER = [1, 1, 1, 2, 2, 2, 3, 3, 3, 3];
function deal(f, skip = []) {
  const used = new Set(), topics = new Set(), pool = shuffle(R, f);
  return TIER.map((t) => { const ok = (r, s) => !used.has(r.id) && (s || !skip.includes(r.id)); const r = pool.find((r) => r.tier === t && ok(r)) ?? pool.find((r) => r.tier === t && ok(r, 1)) ?? pool.find((r) => ok(r, 1)) ?? pool[0]; used.add(r.id); return r; });
}
const at = (name) => (stage.dataset.at = name);
function enter(k) { const p = PLACES[k]; $('#bg').src = `pic/${p.key}.webp`; G.seat($('#over'), p.eyes); }
function reset() { said.replaceChildren(); G.clear(); cam.style.cssText = ''; vig.style.cssText = ''; for (let k = 0; k < 6; k++) { G.mouth(k, false); } }
function bubble(who, text, cls = '') { const b = document.createElement('span'), [x, y] = AT[who]; b.textContent = text; b.className = cls; b.style.cssText = `left:${x}%;top:${y}%`; said.append(b); const w = b.offsetWidth / said.offsetWidth * 50 + 1.5; b.style.left = Math.min(98.5 - w + 1.5, Math.max(w, x)) + '%'; if (!cls) { const s = $('#scene').getBoundingClientRect(), r = b.offsetHeight; G.tail([x * 10.24, y * 15.36 + r / s.height * 1536], TIP[who]); } return b; }
async function speak(who, text) { G.lookAt(TIP[who], who); G.face(who, G.ME); G.mouth(who, true); bubble(who, text); S.talk(who, text.length); await wait(slow ? 1300 : 900); G.mouth(who, false); G.clear(); }
// 한 자리. 고른 번호(0이 맞는 말)를 돌려준다. 못 고르면 -1
async function sit(r, n, hear, first) {
  reset(); at('play'); panel.innerHTML = '';
  const has = ORDER.filter((s) => r.say[s]), talk = has.slice(-hear);
  for (let s = 0; s < 6; s++) G.shut(s, !r.say[s]);
  G.lookAt(G.ME); await wait(first ? 350 : 500);
  for (const s of talk) await speak(s, r.say[s]);
  G.lookAt(G.ME); S.beat();
  if (first) bubble(5, '야, 너 차례야. 비슷하게 말해.', 'psst').style.cssText = 'left:64%;top:37.5%';
  const secs = first || slow ? 0 : [0, 0, 5, 5, 5, 4.5, 4.5, 4, 4, 3.5][n] || 5.5;
  panel.innerHTML = `<h2>내 차례다</h2><div id="picks">${shuffle([0, 1, 2], rng(r.id * 97)).map((k) => `<button class="yel" data-k="${k}">${h(r.pick[k])}</button>`).join('')}</div>`;
  const me = run;
  return new Promise((done, no) => {
    const T = []; const stop = (k) => { T.forEach(clearTimeout); const s = getComputedStyle(cam).transform; cam.style.transition = 'none'; cam.style.transform = s; me === run ? done(k) : no('그만'); };
    panel.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { panel.onclick = null; stop(+b.dataset.k); } };
    if (secs) { const ms = secs * 1000 / FAST; cam.style.transition = `transform ${ms}ms linear`; cam.style.transform = 'scale(1.11)'; vig.style.transition = `opacity ${ms}ms cubic-bezier(.7,0,1,.6)`; vig.style.opacity = 1; let t = 0, gap = 900; while (t < ms - 200) { T.push(setTimeout(S.beat, t)); t += gap; gap = Math.max(330, gap * .82); } T.push(setTimeout(() => { panel.onclick = null; stop(-1); }, ms)); }
  });
}
async function mine(text) { panel.innerHTML = `<div id="mine">${h(text)}</div>`; S.hush(); S.me(); vig.style.transition = 'opacity .1s'; vig.style.opacity = 0; await wait(850); }
async function passed(r) {
  S.nod(); for (let s = 0; s < 6; s++) if (r.say[s]) G.shut(s, true); await wait(230); for (let s = 0; s < 6; s++) G.shut(s, !r.say[s]);
  G.lookAt([512, 620]);
  panel.innerHTML = `<p class="was">질문은 이거였다</p><p class="ask">${h(r.q)}</p><p class="fact">AI ${r.of}곳 중 ${r.n}곳이 ${h(r.pick[0])}도 말했다</p>`;
  await Promise.race([wait(2300), new Promise((ok) => stage.addEventListener('pointerdown', ok, { once: true }))]); await wait(30);
}
async function blink(mid) { lids.className = 'shut'; await wait(340); await mid(); lids.className = ''; await wait(260); }
async function place(k) { await blink(async () => { reset(); panel.innerHTML = ''; const p = $('#place'); p.innerHTML = `<small>또 졸았다</small>${PLACES[k].name}`; p.hidden = false; lids.className = ''; enter(k); await wait(1150); lids.className = 'shut'; await wait(300); p.hidden = true; }); }
async function shown(r, k, n, pk, from) {
  at('caught'); S.slam(); const p = PLACES[pk], x = k < 0 ? '……' : r.pick[k];
  const v = k < 0 ? '……대답이 없으시네요.' : p.say(r.t, x);
  caught.innerHTML = `<img src="pic/${p.key}-stare.webp" alt="여섯 사람이 얼굴을 들이밀고 나를 쳐다본다"><div class="talk"><div class="word" style="--w:${Math.min(16, 78 / Math.max(3, x.length))}cqw">${h(x)}</div><p class="verdict late" style="animation-delay:.7s">“${h(v)}”</p><p class="was late" style="animation-delay:1.7s">질문은 이거였다</p><p class="ask late" style="animation-delay:1.7s">${h(r.q)}</p>${from ? `<p class="fact late" style="animation-delay:2s">${from}</p>` : ''}<div class="act late" style="animation-delay:2.1s"><button class="yel" id="send">친구도 앉혀 보기</button><button class="line" id="again">다시 하기</button><p class="src"><button id="ask6">다들 뭐라고 했길래?</button> 출처: <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank.com</a></p></div></div>`;
  caught.hidden = false; stage.classList.add('shake'); setTimeout(() => stage.classList.remove('shake'), 320);
  $('#send').onclick = () => send(r, k, pk); $('#again').onclick = () => play(); $('#ask6').onclick = () => who(r);
}
function who(r) { const d = $('#who'); d.innerHTML = `<h2>${h(r.q)}</h2><dl>${AI.map((a, s) => (r.say[s] ? `<dt>${a}</dt><dd>${h(r.say[s])}</dd>` : '')).join('')}</dl><p class="src" style="margin-top:12px">여섯 사람이 한 말은 AI가 실제로 한 답입니다. ${data.week.replaceAll('-', '.')} 주에 잰 것. <a href="https://www.genrank.com/ko-kr/q/${r.slug}" target="_blank" rel="noopener">GenRank에서 보기</a></p><button class="yel">닫기</button>`; d.showModal(); d.onclick = (e) => { if (e.target === d || e.target.closest('.yel')) d.close(); }; }
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.className = 'on'; setTimeout(() => (e.className = ''), 1800); };
const send = (r, k, pk) => give(`나 ${PLACES[pk].name}에서 질문 못 듣고 대답했다가 들켰다. 네가 앉아 봐.`, `${location.origin}${location.pathname}?r=${r.id}&a=${k}&p=${pk}`);
async function give(text, url) { try { if (navigator.share) return await navigator.share({ text, url }); await navigator.clipboard.writeText(`${text}\n${url}`); toast('복사했어요. 친구한테 붙여 넣으세요.'); } catch (e) { if (e.name !== 'AbortError') toast('복사가 안 됐어요.'); } }
async function out() {
  at('end'); reset(); G.lookAt([512, 620]); S.nod();
  panel.innerHTML = '<div id="mine">안 들켰다</div><p class="ask">열 번 다 눈치로 넘겼다.<br>지구도 무사하다.</p><button class="yel" id="send">친구도 앉혀 보기</button><button class="line" id="again">다시 하기</button><p class="src">출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a></p>';
  $('#again').onclick = () => play(); $('#send').onclick = () => give('질문 하나도 못 듣고 열 번 다 넘겼다. 너도 앉아 봐.', location.origin + location.pathname);
}
async function play(one) {
  run++; S.wake(); caught.hidden = true; $('#place').hidden = true; if (location.search && !one) history.replaceState(null, '', FAST > 1 ? '?빨리=' + FAST : location.pathname);
  const day = today(), fresh = store.get('day') !== day, seen = store.get('seen') ?? [];
  const list = one ? [one.r] : deal(fresh ? rng(day) : Math.random, seen); store.set('day', day);
  try {
    for (let n = 0; n < list.length; n++) {
      const pk = one ? one.p : n >> 1, r = list[n], first = n === 0 && !store.get('done');
      if (n === 0) await blink(async () => { reset(); panel.innerHTML = ''; at('play'); enter(pk); await wait(420); }); else if (!(n % 2)) await place(pk);
      S.room(); const k = await sit(r, one ? 1 : n, one ? 6 : HEAR[n], first || !!one);
      await mine(k < 0 ? '……' : r.pick[k]); store.set('done', 1);
      if (!one) store.set('seen', [...seen, ...list.slice(0, n + 1).map((x) => x.id)].slice(-Math.floor(R.length * .7)));
      if (k !== 0) return await shown(r, k, n, pk, one && (one.a === k ? '친구도 똑같이 말했다가 들켰다' : one.a > 0 ? `친구는 “${h(r.pick[one.a])}”라고 했다` : ''));
      await passed(r);
      if (one) { panel.innerHTML += `<p class="fact">${one.a > 0 ? `친구는 여기서 “${h(r.pick[one.a])}”라고 했다` : '친구는 여기서 말을 못 했다'}</p><button class="yel" id="on">계속 앉아 있기</button>`; $('#on').onclick = () => play(); return; }
    }
    await out();
  } catch (e) { if (e !== '그만') throw e; }
}
enter(0); G.lookAt(G.ME);
const P = new URLSearchParams(location.search), sent = R.find((r) => r.id === +P.get('r'));
if (sent) { const p = PLACES[+P.get('p')] ? +P.get('p') : 0; enter(p); $('.sub').textContent = `친구가 ${PLACES[p].name}에서 들킨 자리입니다`; $('#go').textContent = '내가 앉아 보기'; $('#go').onclick = () => play({ r: sent, a: +P.get('a'), p }); } else $('#go').onclick = () => play();
$('#snd').onclick = (e) => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); e.target.textContent = v ? '소리 켬' : '소리 끔'; S.set(v); };
$('#slow').setAttribute('aria-pressed', slow); $('#slow').onclick = (e) => { slow = !slow; store.set('slow', slow); e.target.setAttribute('aria-pressed', slow); if (slow) toast('시간 제한 없이 천천히 합니다'); };
