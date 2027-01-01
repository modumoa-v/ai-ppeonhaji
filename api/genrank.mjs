// GenRank.com API v2를 부르는 곳. 게임에 나오는 이름, 몇 곳이 말했는지, 실제 답 한 줄은 모두 여기서 받은 응답으로 만든다.
//   GET https://www.genrank.com/api/v2/runs                      가장 최근에 다 잰 주
//   GET https://www.genrank.com/api/v2/questions/{slug}/results  질문 하나에 AI 여섯이 한 답
// 순위는 한 주에 한 번 바뀐다. 그래서 받은 답을 저장해 두고, 새 주가 끝났을 때만 다시 부른다(tools/week.mjs).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export function genrank(key, max = 90) {
  let calls = 0, gap = 6100;
  async function get(url, query) {
    for (let turn = 0; turn < 4; turn++) {
      if (calls >= max) throw Error(`정한 ${max}번을 다 불렀습니다. 내일 이어서 받습니다`);
      if (calls++) await sleep(gap);
      let r; try { r = await fetch(`${url}?${new URLSearchParams({ language: 'ko', ...query })}`, { headers: { Authorization: `Bearer ${key}`, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) }); } catch { await sleep(2000 * 2 ** turn); continue; }
      const limit = +r.headers.get('x-ratelimit-limit'); if (limit) gap = Math.ceil(60000 / Math.min(limit, 30)) + 50;
      const body = await r.json().catch(() => null);
      if (r.ok && body) return body;
      if (r.status === 401 || r.status === 403) throw Error(`키를 확인해 주세요(${r.status})`);
      if (r.status === 404) return null;
      if (r.status === 429 && body?.code === 'QUOTA_EXCEEDED') throw Error('오늘 몫을 다 썼습니다. 내일 이어서 받습니다');
      await sleep(Math.min(+r.headers.get('retry-after') || 3 * 2 ** turn, 120) * 1000);
    }
    return null;
  }
  return {
    calls: () => calls,
    async latestWeek() {
      const runs = (await get('https://www.genrank.com/api/v2/runs', { weeks: 4 }))?.runs ?? [];
      return runs.filter((r) => r.status === 'completed' && r.scope === 'national' && (r.language ?? 'ko') === 'ko').map((r) => r.week_start).sort().at(-1);
    },
    results: (slug, week) => get(`https://www.genrank.com/api/v2/questions/${slug}/results`, { week }),
  };
}
