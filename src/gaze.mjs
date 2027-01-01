// 머리 여섯을 따로 갈아 끼운다: 0 웃는다, 1 돌리는 중, 2 나를 본다. 나를 볼 때만 눈동자를 그린다
const NS = 'http://www.w3.org/2000/svg', el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
// 머리는 벽과 따로 오려 두었다. 그림 한 장에 (겹 셋 x 표정 셋)이 세로로 쌓여 있고, 뒤에 앉은 사람부터 그린다
const LAYER = [2, 1, 0, 0, 1, 2], ORDER = [2, 1, 0, 3, 4, 5];
let svg, heads = [], eyes = [], state = [], timers = [];
export function seat(root, spots, box, src, keep) {
  const was = keep ? state : [], held = keep ? heads.map((d) => d.classList.contains('hold')) : [];
  svg = root; svg.replaceChildren();
  heads = LAYER.map((l, k) => { const d = document.createElement('i'); d.style.cssText = `background-image:url(${src});clip-path:inset(0 ${k < 3 ? '50% 0 0' : '0 0 50%'});animation-delay:-${(k * .37) % 1.1}s;--l:${l};--t:${[.52, .43, .6, .47, .56, .5][k]}s`; return d; });
  box.replaceChildren(...ORDER.map((k) => heads[k]));
  eyes = Array.from({ length: 6 }, (_, k) => { const g = el('g', { visibility: 'hidden' }); for (const [x, y, rx] of spots.slice(k * 2, k * 2 + 2)) g.append(el('circle', { r: Math.max(4.6, rx * .17), cx: x + (512 - x) / 512 * rx * .22, cy: y + 2, fill: '#0a0a0a' })); svg.append(g); return g; });
  state = Array(6).fill(0); all(0); was.forEach((v, k) => { if (v) put(k, 2); heads[k].classList.toggle('hold', !!held[k]); });
}
// 머리 그림이 늦게 와도 하던 표정은 그대로 두고 입힌다
export const dress = (src) => heads.forEach((d) => (d.style.backgroundImage = `url(${src})`));
const put = (k, v) => { state[k] = v; heads[k].dataset.v = v; eyes[k].setAttribute('visibility', v === 2 ? 'visible' : 'hidden'); };
export const all = (v) => { timers.forEach(clearTimeout); timers = []; for (let k = 0; k < 6; k++) { put(k, v); heads[k].classList.remove('hold', 'say'); } };
export const turn = (k, fast = 1) => { if (state[k]) return; put(k, 1); timers.push(setTimeout(() => put(k, 2), 190 / fast)); };
// 의심을 거두고 천천히 돌아간다
export const back = (k) => { put(k, 1); timers.push(setTimeout(() => { heads[k].classList.remove('hold'); put(k, 0); }, 300)); };
export const turned = (k) => state[k] > 0;
export const hold = () => heads.forEach((d) => d.classList.add('hold'));
export const talk = (who) => heads.forEach((d, k) => d.classList.toggle('say', k === who));
