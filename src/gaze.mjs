import { HEADS } from './places.mjs';
// 머리 여섯을 따로 갈아 끼운다: 0 웃는다, 1 돌리는 중, 2 나를 본다. 나를 볼 때만 눈동자를 그린다
const NS = 'http://www.w3.org/2000/svg', el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const TOP = 510, TALL = 420;
let svg, heads = [], eyes = [], state = [], timers = [];
export function seat(root, spots, box, src) {
  svg = root; svg.replaceChildren(el('g', { id: 'tails' }));
  heads = HEADS.map((p, k) => { const d = document.createElement('i'), c = []; for (let j = 0; j < p.length; j += 2) c.push(`${p[j] / 10.24}% ${(p[j + 1] - TOP) / TALL * 100}%`); d.style.cssText = `background-image:url(${src});clip-path:polygon(${c.join()});transform-origin:${[8, 20, 38, 63, 78, 95][k]}% 96%;animation-delay:-${(k * .37) % 1.1}s;--t:${[.52, .43, .6, .47, .56, .5][k]}s`; return d; });
  box.replaceChildren(...heads);
  eyes = Array.from({ length: 6 }, (_, k) => { const g = el('g', { visibility: 'hidden' }); for (const [x, y, rx] of spots.slice(k * 2, k * 2 + 2)) g.append(el('circle', { r: Math.max(4.6, rx * .17), cx: x + (512 - x) / 512 * rx * .22, cy: y + 2, fill: '#0a0a0a' })); svg.append(g); return g; });
  state = Array(6).fill(0); all(0);
}
const put = (k, v) => { state[k] = v; heads[k].dataset.v = v; eyes[k].setAttribute('visibility', v === 2 ? 'visible' : 'hidden'); };
export const all = (v) => { timers.forEach(clearTimeout); timers = []; for (let k = 0; k < 6; k++) { put(k, v); heads[k].classList.remove('hold', 'say'); } };
export const turn = (k, fast = 1) => { if (state[k]) return; put(k, 1); timers.push(setTimeout(() => put(k, 2), 190 / fast)); };
// 의심을 거두고 천천히 돌아간다
export const back = (k) => { put(k, 1); timers.push(setTimeout(() => { heads[k].classList.remove('hold'); put(k, 0); }, 300)); };
export const turned = (k) => state[k] > 0;
export const hold = () => heads.forEach((d) => d.classList.add('hold'));
export const talk = (who) => heads.forEach((d, k) => d.classList.toggle('say', k === who));
export const tail = ([bx, by], [tx, ty]) => { const p = el('path', { d: `M${bx - 17} ${by - 12}L${tx} ${ty}L${bx + 23} ${by - 12}`, fill: '#fff', stroke: '#0a0a0a', 'stroke-width': 7, 'stroke-linejoin': 'round' }); svg.querySelector('#tails').replaceChildren(p); };
export const clear = () => svg.querySelector('#tails').replaceChildren();
