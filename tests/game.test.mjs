import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { RULE, deal, hand, swallow } from '../src/deal.mjs';
const { week, rounds: R } = JSON.parse(fs.readFileSync('data/rounds.json'));
test('얘기마다 맞는 말은 세 곳 넘게, 엉뚱한 말과 사람 함정은 아무도 안 말했다', () => { assert.match(week, /^\d{4}-\d\d-\d\d$/); for (const r of R) { assert.ok(r.n[0] >= 3 && r.n[1] >= 1 && r.n[1] <= 2 && r.n.length > 3 && r.n.slice(2).every((x) => !x), r.q); assert.equal(new Set([...r.pick, ...r.lines.map((l) => l[1])]).size, r.pick.length + 4, r.q); assert.equal(new Set(r.lines.map((l) => l[0])).size, 4, r.q); } });
test('한 판은 서로 다른 일곱 얘기이고 뒤로 갈수록 어렵다', () => { for (let k = 0; k < 300; k++) { const d = deal(R, Math.random, R.filter(() => Math.random() < .7).map((r) => r.id)); assert.equal(new Set(d.map((r) => r.id)).size, 7); assert.deepEqual(d.map((r) => r.lv), RULE.lv); } });
test('다 맞히면 안 들키고, 다 틀리면 들킨다', () => { let a = [0, 0], b = [0, 0]; RULE.lv.forEach((_, n) => { a = RULE.next(...a, 0, n); b = RULE.next(...b, 1, n); }); assert.equal(a[0], 0); assert.equal(b[0], RULE.full); });
test('빌드한 쪽: 첫 HTML에 내용과 제목, 공유 그림, GenRank 링크가 있고 키가 없다', { skip: !fs.existsSync('dist/q') }, () => {
  const seen = new Set(); for (const r of R) { const s = fs.readFileSync(`dist/q/${r.slug}/index.html`, 'utf8'), t = s.match(/<title>(.*?)<\/title>/)[1]; assert.ok(!seen.has(t)); seen.add(t); assert.ok(s.includes(`https://www.genrank.com/ko-kr/q/${r.slug}`) && s.includes(r.pick[3]) && s.includes('og:image') && !/grk_/.test(s)); assert.ok(fs.existsSync(`dist/og/${r.slug}.jpg`), r.slug); }
  assert.ok(!/grk_/.test(fs.readFileSync('dist/app.js', 'utf8')));
});
test('말 삼키기: AI 답이면 넘어가고, 아니면 반은 다시 고른다', () => { assert.equal(swallow(0), 'said'); assert.equal(swallow(3, () => .4), 'again'); assert.equal(swallow(1, () => .6), 'over'); });
test('같은 얘기는 여덟 판 안에 다시 안 나온다', () => { let seen = []; const last = new Map(); for (let g = 0; g < 100; g++) { const d = deal(R, Math.random, seen).map((r) => r.id); for (const id of d) { if (last.has(id)) assert.ok(g - last.get(id) >= 8, `${g - last.get(id)}판 만에`); last.set(id, g); } seen = [...seen.filter((x) => !d.includes(x)), ...d]; } });
test('말 셋은 언제나 맞는 말 하나에 틀린 말 둘이고, 들은 말은 다시 안 나온다', () => { for (const r of R) for (let n = 0; n < 7; n++) { const heard = r.lines.slice(-RULE.hear[n]), a = hand(r, n, Math.random, heard); assert.equal(a.length, 3); assert.equal(a.filter((x) => RULE.cost(r, x.k) === 0).length, 1, r.q); assert.equal(new Set(a.map((x) => x.text)).size, 3); assert.ok(a.every((x) => x.text && !heard.some((l) => l[2] === x.text)), r.q); } });
test('조금씩만 빨라진다: 뒤로 갈수록 빠르되 첫 자리의 80%보다 짧아지지 않는다', () => { for (let n = 1; n < 7; n++) assert.ok(RULE.pace(n) < RULE.pace(n - 1) && RULE.pace(n) >= .8); });
