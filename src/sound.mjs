// 소리는 전부 그 자리에서 만든다
let c, on = true, out, hum;
export const wake = () => { try {
  if (!c) {
    c = new AudioContext(); out = c.createGain(); out.gain.value = .74; // 여럿이 겹쳐도 깨지지 않게 줄이고, 거친 윗소리를 깎고, 튀는 곳을 눌러 준다
    const low = c.createBiquadFilter(), press = c.createDynamicsCompressor(); low.type = 'lowpass'; low.frequency.value = 4500; press.threshold.value = -7; press.knee.value = 6; press.ratio.value = 14; press.attack.value = .002; press.release.value = .12; out.connect(low).connect(press).connect(c.destination);
  }
  return c.resume();
} catch {} };
export const set = (v) => { on = v; if (out) out.gain.value = v ? .74 : 0; };
const tone = (f, d, { type = 'sine', v = .2, to = f, at = 0, via = out } = {}) => { if (!c || !on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .014); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(via ?? out); o.start(t); o.stop(t + d + .02); };
export const talk = (seat, n) => { const f = [120, 215, 105, 150, 240, 132][seat]; for (let k = 0; k < Math.min(n, 5); k++) tone(f * (1 + (k % 2) * .16), .075, { type: 'triangle', v: .22, at: k * .085, to: f * .92 }); };
export const beat = () => { tone(62, .13, { v: .55, to: 42 }); tone(56, .15, { v: .4, to: 38, at: .17 }); navigator.vibrate?.(18); };
export const me = () => { tone(190, .11, { type: 'triangle', v: .12, to: 230 }); tone(230, .16, { type: 'triangle', v: .12, to: 180, at: .1 }); };
export const nod = () => { tone(150, .16, { type: 'triangle', v: .25, to: 120 }); tone(120, .3, { type: 'triangle', v: .25, to: 95, at: .16 }); };
export const slam = () => { tone(110, .5, { type: 'triangle', v: .55, to: 34 }); tone(55, .8, { v: .7, to: 28 }); navigator.vibrate?.([70, 40, 120]); };
// 하하: 짧은 소리를 내려가며 여러 번. 여러 사람이 겹친다
export const laugh = (n = 3) => { for (let p = 0; p < n; p++) { const f = [170, 290, 135, 230, 330, 150][(Math.random() * 6) | 0], s = Math.random() * .25, k = 3 + ((Math.random() * 3) | 0); for (let q = 0; q < k; q++) tone(f * (1.12 - q * .05), .09, { type: 'triangle', v: .09, at: s + q * .13, to: f * (.9 - q * .04) }); } };
// 한 사람만 작게 웃는다. 의심이 풀릴수록(v) 커진다
export const chuckle = (seat, v) => { const f = [135, 290, 150, 230, 330, 170][seat]; for (let q = 0; q < 3; q++) tone(f * (1.1 - q * .05), .1, { type: 'triangle', v, at: .3 + q * .15, to: f * (.9 - q * .04) }); };
// 고개 돌아가는 소리: 목에서 나는 낮은 끼익
export const turn = (k = 0) => { tone(88 - k * 5, .34, { type: 'triangle', v: .26, to: 58 - k * 4 }); tone(44, .3, { v: .5, to: 34 }); navigator.vibrate?.(14); };
// 웃음이 뚝 끊긴 뒤의 울림
export const drop = () => { quiet(); hush(); tone(1900, 1.5, { v: .018, to: 1880 }); tone(48, 1.2, { v: .5, to: 26 }); };
// 꿀꺽
export const gulp = () => { tone(260, .16, { v: .3, to: 90 }); tone(120, .2, { v: .4, to: 60, at: .17 }); };
// 내가 말하는 소리 한 토막
export const syl = (k) => tone(200 + (k % 3) * 22, .07, { type: 'triangle', v: .08, to: 190 });
// 앉아 있는 동안 저쪽에서 작게 웅성거린다. 거친 음(톱니, 네모)은 지지직거려서 안 쓴다. 노래는 첫 화면과 끝까지 버텼을 때만 나온다
const murmur = () => { const f = [120, 215, 105, 150, 240, 132][(Math.random() * 6) | 0], n = 2 + ((Math.random() * 4) | 0); if (c.state === 'running') for (let k = 0; k < n; k++) tone(f * (1 + Math.random() * .18), .1, { type: 'triangle', v: .035, at: k * .12, to: f * .94 }); hum = setTimeout(murmur, 260 + Math.random() * 520); };
export const room = () => { quiet(); if (c && !hum) murmur(); };
export const hush = () => { clearTimeout(hum); hum = null; };
// 살금살금 눈치 보는 곡. 낮은 줄 튕기는 소리에 높은 소리가 가끔 대꾸한다. 0이 낮은 라, 1이 반음
const LOW = [0, , , -5, , 0, , 3, 5, , 3, , 0, , -2, , 0, , , -5, , 0, , 3, 7, , 6, , 5, , -5, ,], HIGH = { 5: 24, 6: 27, 13: 26, 14: 24, 21: 24, 22: 27, 23: 31, 29: 30, 30: 29 };
const beatlen = .254; let line, timer, step = 0, next = 0;
export const pluck = (k, at) => {
  const a = LOW[k % 32], b = HIGH[k % 32], hz = (n) => 220 * 2 ** (n / 12); // 폰 스피커가 낼 수 있는 높이
  if (a !== undefined) { tone(hz(a), .62, { type: 'triangle', v: .34, at, via: line }); tone(hz(a) * 2, .4, { v: .15, at, via: line }); }
  if (b !== undefined) tone(hz(b), .42, { type: 'triangle', v: .19, at, via: line });
  if (k % 8 === 4) tone(1300, .04, { v: .12, to: 700, at, via: line });
};
export const music = () => {
  hush(); if (!c || line) return; line = c.createGain(); line.gain.value = .55; line.connect(out); next = 0;
  const go = () => { if (c.state !== 'running') return; if (next < c.currentTime) next = c.currentTime + .06; while (next < c.currentTime + .35) { pluck(step, next - c.currentTime + (step % 2) * beatlen * .16); step = (step + 1) % 32; next += beatlen; } };
  go(); timer = setInterval(go, 90);
};
// 뚝 끊긴다
export const quiet = () => { if (!line) return; clearInterval(timer); line.gain.setTargetAtTime(0, c.currentTime, .012); const old = line; setTimeout(() => old.disconnect(), 300); line = null; step = 0; };
// 다른 창을 보는 동안은 쉰다
globalThis.document?.addEventListener('visibilitychange', () => { if (c) document.hidden ? c.suspend() : c.resume(); });
