// /ask: 적은 이름을 AI 답에서 찾기(ask.mjs). /pick: 한 판 기록(pick.mjs). 나머지는 dist/ 의 파일
import { ask } from './ask.mjs';
import pick from './pick.mjs';
export default { fetch: (req, env, ctx) => (new URL(req.url).pathname.endsWith('/ask') ? ask(req, env, ctx) : pick.fetch(req, env, ctx)) };
