// 소리는 전부 그 자리에서 만든다
let c, on = true, out, hum;
// 소리 장치를 켜는 데 길게는 1초 가까이 걸려서, 누르기 전 한가할 때 미리 켜 둔다. 소리는 누른 뒤(wake)에만 난다
export const warm = () => { try {
  if (!c) {
    c = new AudioContext({ latencyHint: .1 }); // 바쁜 기기에서도 안 끊기게 조금 미리 만들어 둔다
    out = c.createGain(); out.gain.value = 2; // 여럿이 겹쳐도 깨지지 않게 줄이고, 거친 윗소리를 깎고, 튀는 곳을 눌러 준다
    const high = c.createBiquadFilter(), low = c.createBiquadFilter(), press = c.createDynamicsCompressor(); low.type = 'lowpass'; low.frequency.value = 4500; press.threshold.value = -5; press.knee.value = 6; press.ratio.value = 14; press.attack.value = .012; press.release.value = .3; high.type = 'highpass'; high.frequency.value = 80; // 작은 스피커를 떨게만 하는 너무 낮은 음은 덜어 낸다
    out.connect(high).connect(low).connect(press).connect(c.destination);
  }
} catch {} };
export const wake = () => { warm(); try { return c.resume(); } catch {} };
export const set = (v) => { on = v; if (out) out.gain.value = v ? 2 : 0; if (hum) hum.way.gain.value = v ? 1 : 0; };
const tone = (f, d, { type = 'sine', v = .2, to = f, at = 0, via = out, rise = .014 } = {}) => { if (!c || !on) return; const t = c.currentTime + .03 + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + rise); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.gain.linearRampToValueAtTime(0, t + d + .015); o.connect(g).connect(via ?? out); o.start(t); o.stop(t + d + .02); };
// 말소리: 폰 스피커가 부드럽게 낼 수 있는 높이로, 둥글게 이어서 웅얼거린다
export const talk = (seat, n) => { const f = [208, 330, 185, 262, 370, 233][seat]; for (let k = 0; k < Math.min(n, 5); k++) { const g = f * (1 + (k % 2) * .14); tone(g, .13, { v: .2, at: k * .095, to: g * .94, rise: .03 }); tone(g * 2, .11, { v: .1, at: k * .095, to: g * 1.9, rise: .03 }); } };
export const beat = () => { tone(62, .13, { v: .55, to: 42 }); tone(56, .15, { v: .4, to: 38, at: .17 }); navigator.vibrate?.(18); };
export const me = () => { tone(190, .11, { type: 'triangle', v: .12, to: 230 }); tone(230, .16, { type: 'triangle', v: .12, to: 180, at: .1 }); };
export const nod = () => { tone(150, .16, { type: 'triangle', v: .25, to: 120 }); tone(120, .3, { type: 'triangle', v: .25, to: 95, at: .16 }); };
export const slam = () => { tone(110, .5, { type: 'triangle', v: .44, to: 48 }); tone(55, .8, { v: .18, to: 28 }); tone(205, .38, { type: 'triangle', v: .38, to: 80 }); navigator.vibrate?.([70, 40, 120]); };
// 하하: 짧은 소리를 내려가며 여러 번. 여러 사람이 겹친다
export const laugh = (n = 3) => { for (let p = 0; p < n; p++) { const f = [170, 290, 135, 230, 330, 150][(Math.random() * 6) | 0], s = Math.random() * .25, k = 3 + ((Math.random() * 3) | 0); for (let q = 0; q < k; q++) tone(f * (1.12 - q * .05), .09, { type: 'triangle', v: .09, at: s + q * .13, to: f * (.9 - q * .04) }); } };
// 한 사람만 작게 웃는다. 의심이 풀릴수록(v) 커진다
export const chuckle = (seat, v) => { const f = [135, 290, 150, 230, 330, 170][seat]; for (let q = 0; q < 3; q++) tone(f * (1.1 - q * .05), .1, { type: 'triangle', v, at: .3 + q * .15, to: f * (.9 - q * .04) }); };
// 고개 돌아가는 소리: 목에서 나는 낮은 끼익
export const turn = (k = 0) => { tone(228 - k * 9, .26, { type: 'triangle', v: .27, to: 168 - k * 7, rise: .03 }); navigator.vibrate?.(14); };
// 웃음이 뚝 끊긴 뒤의 울림
export const drop = () => { quiet(); hush(); tone(1900, 1.5, { v: .009, to: 1880 }); };
// 틀린 순간: 뚜둥
export const wrong = () => { tone(311, .2, { type: 'triangle', v: .34, to: 300 }); tone(208, .75, { type: 'triangle', v: .35, to: 186, at: .17 }); tone(416, .4, { v: .1, to: 380, at: .17 }); navigator.vibrate?.([30, 50, 60]); };
// 꿀꺽
export const gulp = () => { tone(260, .16, { v: .3, to: 90 }); tone(120, .2, { v: .4, to: 60, at: .17 }); };
// 내가 말하는 소리 한 토막
export const syl = (k) => tone(200 + (k % 3) * 22, .07, { type: 'triangle', v: .08, to: 190 });
// 앉아 있는 동안 깔리는 우우웅. 둥근 음(사인)만, 작은 스피커가 떨지 않는 높이로. 눌러 주는 장치(press)를 거치면 말소리마다 울렁거려서 곧장 내보낸다
export const room = () => {
  quiet(); if (!c || hum) return; const t = c.currentTime, g = c.createGain(), way = c.createGain(), l = c.createOscillator(), w = c.createGain(), os = [[196, .016], [294, .005]].map(([hz, v]) => { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = hz; q.gain.value = v; o.connect(q).connect(g); o.start(t); return o; });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1.2); l.frequency.value = .22; w.gain.value = .35; l.connect(w).connect(g.gain); l.start(t); way.gain.value = on ? 1 : 0; g.connect(way).connect(c.destination); hum = { g, way, os: [...os, l] };
};
export const hush = () => { if (!hum) return; const t = c.currentTime, { g, way, os } = hum; hum = null; way.gain.setTargetAtTime(0, t, .03); os.forEach((o) => o.stop(t + .3)); setTimeout(() => way.disconnect(), 450); };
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
