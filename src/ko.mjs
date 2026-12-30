// 조사: 영문·숫자는 소리로 고른다
const D = { 0: 1, 1: 8, 2: 0, 3: 1, 4: 0, 5: 0, 6: 1, 7: 8, 8: 8, 9: 0 }, E = { l: 8, m: 1, n: 1, r: 8 };
const end = (s) => { const c = s.replace(/[^가-힣a-z0-9]/gi, '').at(-1) ?? ''; if (/[가-힣]/.test(c)) return (c.charCodeAt(0) - 0xac00) % 28; return D[c] ?? E[c.toLowerCase()] ?? 0; };
export const ro = (s) => s + (end(s) && end(s) !== 8 ? '으로' : '로');
export const ra = (s) => s + (end(s) ? '이라' : '라');
export const i = (s) => s + (end(s) ? '이' : '가');
export const eun = (s) => s + (end(s) ? '은' : '는');
