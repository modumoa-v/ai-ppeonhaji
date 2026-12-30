// 일곱 번 끼어드는 규칙. 뒤로 갈수록 헷갈리는 얘기(lv)가 나오고, 듣는 말(hear)과 시간(secs)이 준다
// 보기(mix): 0 맞는 말, 1 한두 곳만 말한 이름, 2 엉뚱한 말, 3 사람은 바로 떠올리지만 AI는 아무도 안 꼽은 이름
const full = 5, cost = { 0: 0, 1: 1, 2: 3, 3: 2, '-1': 2 }, late = 3;
export const RULE = {
  late, full, cost,
  lv: [0, 0, 1, 1, 2, 2, 2], hear: [4, 4, 3, 2, 2, 2, 2], secs: [12, 10, 9, 8, 7, 6, 5.5],
  mix: (n) => (n < 1 ? [0, 1, 2] : n < 3 ? [0, 2, 3] : [0, 1, 3]),
  // 의심: 틀린 만큼 쌓이고 뒤에서는 더 쌓인다. 두 번 이어서 잘 넘기면 하나 준다
  next: (doubt, streak, k, n) => { const s = k ? 0 : streak + 1; return [Math.min(full, Math.max(0, doubt + cost[k] + (k && n >= late ? 1 : 0) - (s && s % 2 === 0 ? 1 : 0))), s]; },
};
export const shuffle = (a, f) => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = (f() * (k + 1)) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };
// 자리마다 맞는 난이도에서, 안 해 본 얘기부터 꺼낸다
export function deal(R, f, skip = []) {
  const p = shuffle(R, f), q = [...p.filter((r) => !skip.includes(r.id)), ...p.filter((r) => skip.includes(r.id))];
  return RULE.lv.map((v) => { const k = q.findIndex((r) => (r.lv ?? 0) === v); return q.splice(Math.max(0, k), 1)[0]; });
}
