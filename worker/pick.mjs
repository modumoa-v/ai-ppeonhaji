// 한 판에 한 줄: 자리마다 어떤 보기가 나왔고 뭘 골랐는지, 몇 번째에서 들켰는지. 주소(IP), 기기, 이름은 읽지도 남기지도 않는다
const word = (s) => typeof s === 'string' && s.length > 0 && s.length <= 30, int = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
// 한 자리 = [얘기 번호, 나온 이름들, 고른 자리(-1은 말 못 함), AI가 한 말이면 1, 삼켰으면 1]
const sat = (p) => Array.isArray(p) && p.length === 5 && int(p[0], 1, 1e9) && Array.isArray(p[1]) && int(p[1].length, 1, 3) && p[1].every(word) && int(p[2], -1, p[1].length - 1) && int(p[3], 0, 1) && int(p[4], 0, 1);
// end: 몇 번째 말에서 들켰나. 0은 끝까지 버팀, -1은 하다가 나감
export const clean = (d) => d && int(d.end, -1, 7) && Array.isArray(d.picks) && int(d.picks.length, 1, 9) && d.picks.every(sat) ? [Math.floor(Date.now() / 1000), d.end, JSON.stringify(d.picks)] : null;
const MOST = 4000;
export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url); if (!u.pathname.endsWith('/pick')) return env.ASSETS.fetch(req);
    if (req.method !== 'POST' || req.headers.get('origin') !== u.origin || +(req.headers.get('content-length') ?? 0) > MOST) return new Response(null, { status: 403 });
    let row; try { const t = await req.text(); if (t.length <= MOST) row = clean(JSON.parse(t)); } catch {}
    // 저장이 안 돼도(하루 한도를 넘어도) 하던 판에는 아무 일도 없다
    if (row) ctx.waitUntil(env.DB.prepare('INSERT INTO game (t, seat, picks) VALUES (?, ?, ?)').bind(...row).run().catch(() => {}));
    return new Response(null, { status: row ? 204 : 400 });
  },
};
