// 일곱 번 끼어드는 규칙. 뒤로 갈수록 헷갈리는 얘기(lv)가 나오고, 듣는 말(hear)과 시간(secs)이 준다
// 말 번호: 0 AI 셋 이상이 한 말, 1 한두 곳만 한 말, 2 엉뚱한 말, 3부터는 사람이면 떠올리지만 AI는 아무도 안 꼽은 이름
// 사람 말의 세기(want, r.d): 1 티가 난다, 2 그럴듯하다, 3 AI가 했을 법하다. 뒤로 갈수록 센 것이 나온다
const full = 5, late = 3;
export const RULE = {
  late, full, want: [1, 1, 2, 2, 3, 3, 3],
  // 앞쪽(late 전)에서는 그럴듯한 말을 덜 의심한다. 못 고르면 -1
  cost: (r, k, n = 0) => (k < 0 ? 2 : k < 3 ? [0, 1, 2][k] : r.d[k] > 2 && n < late ? 1 : 2),
  lv: [0, 0, 1, 1, 2, 2, 2], hear: [4, 4, 3, 3, 3, 3, 3], secs: [20, 15, 9.5, 8.5, 7.5, 6.5, 6],
  // 말과 웃음의 빠르기: 첫 두 자리는 넉넉하게, 그다음부터 자리마다 3%씩 모르게 빨라진다
  pace: (n) => [1.35, 1.15][n] ?? 1 - .03 * n,
  // 의심: 틀린 만큼 쌓이고 뒤에서는 더 쌓인다. 두 번 이어서 잘 넘기면 하나 준다
  next: (doubt, streak, c, n) => { const s = c ? 0 : streak + 1; return [Math.min(full, Math.max(0, doubt + c + (c && n >= late ? 1 : 0) - (s && s % 2 === 0 ? 1 : 0))), s]; },
};
export const shuffle = (a, f) => { a = [...a]; for (let k = a.length - 1; k > 0; k--) { const j = (f() * (k + 1)) | 0; [a[k], a[j]] = [a[j], a[k]]; } return a; };
// 자리마다 맞는 난이도에서, 안 해 본 얘기부터, 다 해 봤으면 본 지 오래된 얘기부터 꺼낸다
export function deal(R, f, skip = []) {
  const p = shuffle(R, f), q = [...p.filter((r) => !skip.includes(r.id)), ...skip.map((id) => p.find((r) => r.id === id)).filter(Boolean)];
  return RULE.lv.map((v) => { const k = q.findIndex((r) => r.lv === v); return q.splice(Math.max(0, k), 1)[0]; });
}
// 한 자리에 내놓을 말 셋: 맞는 말 하나, 사람 말 둘. 첫 자리는 하나가 엉뚱하다
// 맞는 말은 아직 안 들려준 동료 말로 바뀌기도 한다. 다시 만난 얘기에서는 전에 덜 나온 말부터 나온다
// 뒤쪽(late)에서는 맞는 말은 덜 유명한 것, 사람 말은 더 유명한 것부터 나온다. 유명한 이름만 찍으면 들킨다 (r.w, l[4]: 얼마나 알려졌나 1~5)
// used: 이 얘기에서 여태 내놓은 말의 이름(key)들
export function hand(r, n, f, heard = [], used = []) {
  const times = (key) => used.filter((x) => x === key).length;
  const hard = n >= RULE.late ? 1 : 0;
  const goods = shuffle([{ k: 0, text: r.me[0], key: r.pick[0], w: r.w[0] }, ...r.lines.filter((l) => l[3] >= 3 && !heard.includes(l)).map((l) => ({ k: 0, text: l[2], key: l[1], w: l[4], other: true }))], f).sort((a, b) => times(a.key) - times(b.key) + hard * (a.w - b.w));
  const far = (k) => times(r.pick[k]) * 1.5 + Math.abs(r.d[k] - RULE.want[n]) - hard * r.w[k] * .7, hum = shuffle(r.me.map((_, k) => k).slice(3), f).sort((a, b) => far(a) - far(b));
  // 억울하지 않게: 뒤쪽이라도 맞는 말보다 더 알려진 사람 말은 하나까지만 넣는다. 다 더 알려졌으면 맞는 말을 더 알려진 것으로 바꾼다
  if (hard) {
    const low = Math.min(...hum.map((k) => r.w[k])), g = goods.findIndex((x) => x.w >= low); if (g > 0) goods.unshift(...goods.splice(g, 1));
    if (r.w[hum[0]] > goods[0].w) { const j = hum.findIndex((k) => r.w[k] <= goods[0].w); if (j > 1) hum.splice(1, 0, ...hum.splice(j, 1)); }
  }
  return shuffle([goods[0], ...(n ? [...hum, 1] : [2, ...hum]).slice(0, 2).map((k) => ({ k, text: r.me[k], key: r.pick[k] }))], f);
}
