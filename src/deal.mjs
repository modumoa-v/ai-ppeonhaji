// 일곱 번 끼어드는 규칙. 뒤로 갈수록 헷갈리는 얘기(lv)가 나오고, 듣는 말(hear)과 시간(secs)이 준다
// 말 번호: 0 AI 셋 이상이 한 말, 1 한두 곳만 한 말, 2 엉뚱한 말, 3부터는 사람이면 떠올리지만 AI는 아무도 안 꼽은 이름
// 사람 말의 세기(want, r.d): 1 티가 난다, 2 그럴듯하다, 3 AI가 했을 법하다. 뒤로 갈수록 센 것이 나온다
const full = 5, late = 3;
export const RULE = {
  late, full, want: [1, 1, 2, 2, 3, 3, 3],
  // 그럴듯한 말일수록 덜 의심한다. 못 고르면 -1
  cost: (r, k) => (k < 0 ? 2 : k < 3 ? [0, 1, 3][k] : r.d[k] > 2 ? 1 : 2),
  lv: [0, 0, 1, 1, 2, 2, 2], hear: [4, 4, 3, 2, 2, 2, 2], secs: [13, 11, 10, 9, 8, 7, 6.5],
  // 말과 웃음의 빠르기: 자리마다 3%씩, 모르게 빨라진다
  pace: (n) => 1 - .03 * n,
  // 의심: 틀린 만큼 쌓이고 뒤에서는 더 쌓인다. 두 번 이어서 잘 넘기면 하나 준다
  next: (doubt, streak, c, n) => { const s = c ? 0 : streak + 1; return [Math.min(full, Math.max(0, doubt + c + (c && n >= late ? 1 : 0) - (s && s % 2 === 0 ? 1 : 0))), s]; },
};
// 말 삼키기(한 판에 한 번): AI 답을 삼키면 옆 사람이 대신 말해 줘서 넘어간다. 다른 말을 삼키면 반은 그냥 흘러가고 반은 남은 둘 중에 다시 고른다
export const swallow = (k, f = Math.random) => (k === 0 ? 'said' : f() < .5 ? 'again' : 'over');
export const shuffle = (a, f) => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = (f() * (k + 1)) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };
// 자리마다 맞는 난이도에서, 안 해 본 얘기부터, 다 해 봤으면 본 지 오래된 얘기부터 꺼낸다
export function deal(R, f, skip = []) {
  const p = shuffle(R, f), q = [...p.filter((r) => !skip.includes(r.id)), ...skip.map((id) => p.find((r) => r.id === id)).filter(Boolean)];
  return RULE.lv.map((v) => { const k = q.findIndex((r) => r.lv === v); return q.splice(Math.max(0, k), 1)[0]; });
}
// 한 자리에 내놓을 말 셋: 맞는 말 하나, 사람 말 둘. 첫 자리는 하나가 엉뚱하다
// 맞는 말은 아직 안 들려준 동료 말로 바뀌기도 하고, 사람 말은 지난번에 안 나온 것부터 나온다
export function hand(r, n, f, heard = [], last = []) {
  const spare = r.lines.filter((l) => l[3] >= 3 && !heard.includes(l)), own = f() * (spare.length + 1) | 0;
  const good = own ? { k: 0, text: spare[own - 1][2], other: true } : { k: 0, text: r.me[0] };
  const far = (k) => last.includes(k) * 10 + Math.abs(r.d[k] - RULE.want[n]), hum = shuffle(r.me.map((_, k) => k).slice(3), f).sort((a, b) => far(a) - far(b));
  return shuffle([good, ...(n ? [...hum, 1] : [2, ...hum]).slice(0, 2).map((k) => ({ k, text: r.me[k] }))], f);
}
