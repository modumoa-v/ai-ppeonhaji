// 소리는 전부 그 자리에서 만든다
let c, on = true, hum;
export const wake = () => { try { c ??= new AudioContext(); c.resume(); } catch {} };
export const set = (v) => { on = v; if (!v) hush(); };
const tone = (f, d, { type = 'sine', v = .2, to = f, at = 0 } = {}) => { if (!c || !on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .02); };
export const talk = (seat, n) => { const f = [120, 215, 105, 150, 240, 132][seat]; for (let k = 0; k < Math.min(n, 5); k++) tone(f * (1 + (k % 2) * .16), .075, { type: 'triangle', v: .22, at: k * .085, to: f * .92 }); };
export const beat = () => { tone(62, .13, { v: .55, to: 42 }); tone(56, .15, { v: .4, to: 38, at: .17 }); navigator.vibrate?.(18); };
export const me = () => { tone(190, .11, { type: 'square', v: .1, to: 230 }); tone(230, .16, { type: 'square', v: .1, to: 180, at: .1 }); };
export const nod = () => { tone(150, .16, { type: 'triangle', v: .25, to: 120 }); tone(120, .3, { type: 'triangle', v: .25, to: 95, at: .16 }); };
export const slam = () => { tone(110, .5, { type: 'sawtooth', v: .28, to: 34 }); tone(55, .8, { v: .6, to: 28 }); navigator.vibrate?.([70, 40, 120]); };
export const room = () => { if (!c || !on || hum) return; const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = 120; g.gain.value = .006; o.connect(g).connect(c.destination); o.start(); hum = o; };
export const hush = () => { try { hum?.stop(); } catch {} hum = null; };
