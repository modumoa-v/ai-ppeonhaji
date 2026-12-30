import { MOUTH } from './places.mjs';
// 비워 둔 흰 눈에 눈동자를 그려 넣고, 보는 곳을 부드럽게 옮긴다
const NS = 'http://www.w3.org/2000/svg', el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
export const ME = [512, 1330];
let eyes = [], look = [], at = [], mouths = [], svg, raf, lids = [];
export function seat(root, spots) {
  svg = root; svg.replaceChildren(); cancelAnimationFrame(raf);
  svg.append(el('g', { id: 'tails' }));
  eyes = spots.map(([x, y, rx, ry], k) => { const r = Math.max(4.6, rx * .17), c = el('circle', { r, cx: x, cy: y, fill: '#0a0a0a' }); svg.append(c); return { x, y, rx: rx - r - 4, ry: ry - r - 4, r, c, who: k >> 1, px: 0, py: 0 }; });
  lids = spots.map(([x, y, rx, ry]) => { const g = el('g', { class: 'lid', visibility: 'hidden' }); g.append(el('ellipse', { cx: x, cy: y, rx: rx + 1, ry: ry + 1, fill: '#f7c9a5' }), el('path', { d: `M${x - rx} ${y}q${rx} ${ry * .7} ${rx * 2} 0`, fill: 'none', stroke: '#0a0a0a', 'stroke-width': Math.max(3.5, rx * .12), 'stroke-linecap': 'round' })); svg.append(g); return g; });
  mouths = MOUTH.map(([x, y], k) => { const s = [15, 9, 9, 9, 9, 14][k], m = el('ellipse', { cx: x, cy: y, rx: s, ry: s * .8, fill: '#3a0d0d', stroke: '#0a0a0a', 'stroke-width': 3.5, visibility: 'hidden' }); svg.append(m); return m; });
  look = Array(6).fill(ME); at = Array(6).fill(false); tick();
}
const tick = () => { for (const e of eyes) { const [tx, ty] = look[e.who], dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1, me = look[e.who] === ME, m = me ? .34 : .95; const nx = dx / d * e.rx * m, ny = (me ? .2 : dy / d) * e.ry * m; e.px += (nx - e.px) * .2; e.py += (ny - e.py) * .2; e.c.setAttribute('cx', e.x + e.px); e.c.setAttribute('cy', e.y + e.py); } raf = requestAnimationFrame(tick); };
export const lookAt = (p, not = -1) => { look = look.map((o, k) => (k === not ? o : p)); };
export const face = (who, p) => { look[who] = p; };
export const shut = (who, v) => { at[who] = v; for (const k of [0, 1]) { lids[who * 2 + k].setAttribute('visibility', v ? 'visible' : 'hidden'); eyes[who * 2 + k].c.setAttribute('visibility', v ? 'hidden' : 'visible'); } };
export const awake = (who) => !at[who];
export const mouth = (who, v) => mouths[who].setAttribute('visibility', v ? 'visible' : 'hidden');
export const tail = ([bx, by], [tx, ty]) => { const p = el('path', { d: `M${bx - 17} ${by - 12}L${tx} ${ty}L${bx + 23} ${by - 12}`, fill: '#fff', stroke: '#0a0a0a', 'stroke-width': 7, 'stroke-linejoin': 'round' }); svg.querySelector('#tails').replaceChildren(p); };
export const clear = () => svg.querySelector('#tails').replaceChildren();
