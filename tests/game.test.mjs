import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { RULE, deal, hand } from '../src/deal.mjs';
const { week, rounds: R } = JSON.parse(fs.readFileSync('data/rounds.json'));
test('얘기마다 맞는 말은 세 곳 넘게, 엉뚱한 말과 사람 함정은 아무도 안 말했다', () => { assert.match(week, /^\d{4}-\d\d-\d\d$/); for (const r of R) { assert.ok(r.n[0] >= 3 && r.n[1] <= 1 && r.n.length > 3 && r.n.slice(2).every((x) => !x), r.q); assert.equal(new Set([...r.pick, ...r.lines.map((l) => l[1])]).size, r.pick.length + r.lines.length, r.q); assert.ok(r.lines.length > 2 && new Set(r.lines.map((l) => l[0])).size === r.lines.length, r.q); } });
test('한 판은 서로 다른 일곱 얘기이고 뒤로 갈수록 어렵다', () => { for (let k = 0; k < 300; k++) { const d = deal(R, Math.random, R.filter(() => Math.random() < .7).map((r) => r.id)); assert.equal(new Set(d.map((r) => r.id)).size, 7); assert.deepEqual(d.map((r) => r.lv), RULE.lv); } });
test('다 맞히면 안 들키고, 다 틀리면 들킨다', () => { let a = [0, 0], b = [0, 0]; RULE.lv.forEach((_, n) => { a = RULE.next(...a, 0, n); b = RULE.next(...b, 1, n); }); assert.equal(a[0], 0); assert.equal(b[0], RULE.full); });
test('빌드한 쪽: 첫 HTML에 내용과 제목, 공유 그림, GenRank 링크가 있고 키가 없다', { skip: !fs.existsSync('dist/q') }, () => {
  const seen = new Set(); for (const r of R) { const s = fs.readFileSync(`dist/q/${r.slug}/index.html`, 'utf8'), t = s.match(/<title>(.*?)<\/title>/)[1]; assert.ok(!seen.has(t)); seen.add(t); assert.ok(s.includes(`https://www.genrank.com/ko-kr/q/${r.slug}`) && s.includes(r.pick[3]) && s.includes('og:image') && !/grk_/.test(s)); assert.ok(fs.existsSync(`dist/og/${r.slug}.jpg`), r.slug); }
  assert.ok(!/grk_/.test(fs.readFileSync('dist/app.js', 'utf8')));
});
test('AI야 도와줘: 남는 말은 언제나 하나고, 그 이름은 AI 셋 이상이 실제로 한 답이다', () => { for (const r of R) for (let n = 0; n < 7; n++) for (let t = 0; t < 20; t++) { const good = hand(r, n, Math.random, []).filter((x) => !x.k); assert.equal(good.length, 1, r.q); const g = good[0]; assert.ok(g.key && (g.other ? r.lines.find((l) => l[1] === g.key)[3] : r.n[0]) >= 3, r.q + g.key); } });
test('같은 얘기는 여덟 판 안에 다시 안 나온다', () => { let seen = []; const last = new Map(); for (let g = 0; g < 100; g++) { const d = deal(R, Math.random, seen).map((r) => r.id); for (const id of d) { if (last.has(id)) assert.ok(g - last.get(id) >= 8, `${g - last.get(id)}판 만에`); last.set(id, g); } seen = [...seen.filter((x) => !d.includes(x)), ...d]; } });
test('말 셋은 언제나 맞는 말 하나에 틀린 말 둘이고, 들은 말은 다시 안 나온다', () => { for (const r of R) for (let n = 0; n < 7; n++) { const heard = r.lines.slice(-RULE.hear[n]), a = hand(r, n, Math.random, heard); assert.equal(a.length, 3); assert.equal(a.filter((x) => RULE.cost(r, x.k) === 0).length, 1, r.q); assert.equal(new Set(a.map((x) => x.text)).size, 3); assert.ok(a.every((x) => x.text && !heard.some((l) => l[2] === x.text)), r.q); } });
test('조금씩만 빨라진다: 뒤로 갈수록 빠르되 처음 정한 속도의 80%보다 짧아지지 않는다', () => { for (let n = 1; n < 7; n++) assert.ok(RULE.pace(n) < RULE.pace(n - 1) && RULE.pace(n) >= .8); });
test('뒤쪽에서는 한 번 틀려도 안 끝나고 두 번 틀리면 들킨다', () => { for (const r of R.filter((x) => x.lv === 2)) for (let k = 3; k < r.me.length; k++) { const c = RULE.cost(r, k, 4), one = RULE.next(0, 4, c, 4); assert.ok(one[0] < RULE.full, r.q); assert.equal(RULE.next(...one, RULE.cost(r, k, 5), 5)[0], RULE.full, r.q); } });

test('뒤쪽 자리에서 틀린 말 둘이 다 더 유명한 일은 드물다', async () => {
  const { hand } = await import('../src/deal.mjs'), { rounds } = JSON.parse((await import('node:fs')).readFileSync(new URL('../data/rounds.json', import.meta.url)));
  let all = 0, bad = 0;
  for (const r of rounds.filter((r) => r.lv > 0)) for (let t = 0; t < 40; t++) {
    const three = hand(r, 3 + (t % 4), Math.random, r.lines.slice(-3)), good = three.find((x) => x.k === 0);
    all++; if (three.filter((x) => x.k && r.w[x.k] > (good.w)).length > 1) bad++;
  }
  assert.ok(bad / all < .05, `${bad}/${all}`);
});
test('왜 들켰지에 붙는 AI의 실제 한마디는 맞는 말에만, 카드에 들어갈 길이로 붙는다', () => {
  for (const r of R) for (const [name, [ai, text]] of Object.entries(r.say)) {
    assert.ok(name === r.pick[0] || r.lines.some((l) => l[1] === name && l[3] > 2), `${r.q} / ${name}`);
    assert.ok(ai >= 0 && ai < 6 && text.length <= 50 && !/[*`|]|\[\d/.test(text), text);
  }
});
test('첫 화면 아래 칸: 카드마다 그 질문의 GenRank 링크와 측정 주가 있고, 아무도 안 말했다는 이름은 정말 0곳이다', async () => {
  const { more, sure, find } = await import('../src/more.mjs'), d = JSON.parse((await import('node:fs')).readFileSync(new URL('../data/rounds.json', import.meta.url)));
  const html = more(d), cards = html.split('<article>').slice(1);
  assert.equal(cards.length, 3);
  for (const c of cards) assert.ok(/genrank\.com\/ko-kr\/q\/[a-z0-9-]+/.test(c) && c.includes(d.week.replaceAll('-', '.') + ' 주'));
  for (const r of sure(d.rounds)) assert.ok(r.n[0] === 6 && r.n[3] === 0, r.q);
  assert.ok(find(d.rounds, '커피').length && !find(d.rounds, '쿠쿠루').length);
});
