// 소리는 전부 그 자리에서 만든다
let c, on = true, out;
export const wake = () => { try {
  if (!c) {
    c = new AudioContext(); out = c.createGain(); out.gain.value = .62; // 여럿이 겹쳐도 깨지지 않게 줄이고, 거친 윗소리를 깎고, 튀는 곳을 눌러 준다
    const low = c.createBiquadFilter(), press = c.createDynamicsCompressor(); low.type = 'lowpass'; low.frequency.value = 2200; press.threshold.value = -14; press.ratio.value = 12; press.attack.value = .002; press.release.value = .12; out.connect(low).connect(press).connect(c.destination);
  }
  c.resume();
} catch {} };
export const set = (v) => { on = v; if (out) out.gain.value = v ? .62 : 0; };
const tone = (f, d, { type = 'sine', v = .2, to = f, at = 0 } = {}) => { if (!c || !on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .014); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); };
export const talk = (seat, n) => { const f = [120, 215, 105, 150, 240, 132][seat]; for (let k = 0; k < Math.min(n, 5); k++) tone(f * (1 + (k % 2) * .16), .075, { type: 'triangle', v: .22, at: k * .085, to: f * .92 }); };
export const beat = () => { tone(62, .13, { v: .55, to: 42 }); tone(56, .15, { v: .4, to: 38, at: .17 }); navigator.vibrate?.(18); };
export const me = () => { tone(190, .11, { type: 'triangle', v: .22, to: 230 }); tone(230, .16, { type: 'triangle', v: .22, to: 180, at: .1 }); };
export const nod = () => { tone(150, .16, { type: 'triangle', v: .25, to: 120 }); tone(120, .3, { type: 'triangle', v: .25, to: 95, at: .16 }); };
export const slam = () => { tone(110, .5, { type: 'triangle', v: 1.1, to: 34 }); tone(55, .8, { v: 1.2, to: 28 }); navigator.vibrate?.([70, 40, 120]); };
// 하하: 짧은 소리를 내려가며 여러 번. 여러 사람이 겹친다
export const laugh = (n = 3) => { for (let p = 0; p < n; p++) { const f = [170, 290, 135, 230, 330, 150][(Math.random() * 6) | 0], s = Math.random() * .25, k = 3 + ((Math.random() * 3) | 0); for (let q = 0; q < k; q++) tone(f * (1.12 - q * .05), .09, { type: 'triangle', v: .09, at: s + q * .13, to: f * (.9 - q * .04) }); } };
// 고개 돌아가는 소리: 목에서 나는 낮은 끼익
export const turn = (k = 0) => { tone(88 - k * 5, .34, { type: 'triangle', v: .26, to: 58 - k * 4 }); tone(44, .3, { v: .5, to: 34 }); navigator.vibrate?.(14); };
// 웃음이 뚝 끊긴 뒤의 울림
export const drop = () => { tone(1900, 1.5, { v: .018, to: 1880 }); tone(48, 1.2, { v: .5, to: 26 }); };
// 꿀꺽
export const gulp = () => { tone(260, .16, { v: .3, to: 90 }); tone(120, .2, { v: .4, to: 60, at: .17 }); };
// 내가 말하는 소리 한 토막
export const syl = (k) => tone(200 + (k % 3) * 22, .07, { type: 'triangle', v: .14, to: 190 });
