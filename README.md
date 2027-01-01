# AI 하는 말 뻔하지

AI 여섯이 떠드는 자리에 인간인 내가 끼어 앉았다. 무슨 얘기인지 아무도 안 알려 준다. 앞사람 말만 듣고 눈치껏 한마디 거든다. 수상한 말을 하면 다들 고개를 돌려 쳐다보고, 의심이 차면 "너, 인간이지?"로 끝난다. 한 판에 일곱 번, 2분 안팎이다.

해 보기: https://ai-ppeonhaji.deck-0513906f.workers.dev/

끝나고 "왜 들켰지?"를 누르면 내가 한 말과 AI가 한 말이 나란히 나오고, AI가 실제로 한 답 한 줄이 그대로 붙는다.

떠드는 사람들이 꺼내는 이름은 모두 [GenRank.com](https://www.genrank.com) API로 받은 그 AI의 실제 답이다. 대사는 지어낸 것이다. 초안은 AI(Claude)가 쓰고 사람이 해 보며 고쳤다.

## GenRank.com API를 쓰는 곳

- 부르는 코드: [`api/genrank.mjs`](api/genrank.mjs). `GET /api/v2/runs`로 가장 최근에 다 잰 주를 찾고, `GET /api/v2/questions/{slug}/results`로 질문마다 AI 여섯의 답을 받는다.
- 받아서 저장하기: [`tools/week.mjs`](tools/week.mjs). 순위가 한 주에 한 번 바뀌어서, 새 주가 끝났을 때만 다시 부른다.
- 누가 쓸 때마다: [`worker/ask.mjs`](worker/ask.mjs). 첫 화면 아래 "당신이라면 뭐라고 할래요?"에 이름을 적으면, API에서 받아 D1에 저장해 둔 답 본문을 뒤져 몇 곳이 그 말을 했는지 돌려준다. 하루에 한 번 `/runs`로 새 주를 확인하고, 새 주가 나온 질문은 `/results`를 다시 받아 바꿔 둔다. 적은 이름은 남기지 않는다.
- 세어서 화면 자료로: [`tools/rounds.mjs`](tools/rounds.mjs) → `data/rounds.json`. 몇 곳이 말했는지와 실제 답 한 줄이 들어간다.
- 보이는 곳: 게임 속 이름과 판정, "왜 들켰지?", 첫 화면 아래의 "사람은 다 아는데 AI는 안 꺼낸 이름"과 찾기([`src/more.mjs`](src/more.mjs)), 질문마다 한 쪽([`/q/`](https://ai-ppeonhaji.deck-0513906f.workers.dev/q/)). 모두 측정 주와 그 질문의 GenRank.com 링크가 붙는다.

## 무엇으로 들키나

| 내가 꺼낸 이름 | AI 여섯 가운데 | 의심 |
|---|---|---|
| 뻔한 이름 | 셋 이상 말함 | 안 쌓임. 두 번 이어지면 하나 줄어듦 |
| 애매한 이름 | 한 곳만 말했거나 아무도 안 말함 | 1 |
| 사람이나 할 소리 | 사람은 바로 떠올리는데 답 이름에도 본문에도 없음 | 2. 아주 그럴듯한 이름은 세 번째까지 1 |
| 헛다리 | 얘기를 잘못 알아들음 | 2 |
| 말 못 함 | 시간 안에 못 고름 | 2 |

다섯이 차면 끝난다. 네 번째부터는 틀릴 때마다 하나씩 더 쌓인다. 규칙은 `src/deal.mjs`에 있다.

난이도는 재서 정했다. 무슨 얘기인지 숨기고 다른 AI 둘에게 여러 번 풀려 보고, 자주 속은 얘기를 뒤에 놓았다. 앞말은 안 들려주고 "제일 유명한 이름만 골라라"고도 시켜 봤다. 그렇게만 골라도 맞는 쉬운 얘기는 첫 자리에만 나온다.

## 돌려 보기

Node 24가 필요하다. 자료(`data/rounds.json`)가 들어 있어서 키 없이도 만들어진다.

```
npm install
npm run build     # dist/ 에 만든다
npx serve dist
npm test
```

- `SITE=https://주소/ OPEN=1 npm run build`: 정식 주소로 만들고 검색을 연다. 안 적으면 시안용이라 검색을 막는다.
- `GENRANK_API_KEY=… npm run week`: 새 주 답을 받아 다시 센다. 하루 90번까지만 부르고, 모자라면 다음 날 이어서 받는다.

키는 환경 변수로만 받는다. 브라우저는 GenRank를 부르지 않고, 받은 답 원문은 저장소에 올리지 않는다.

## 안 될 때 화면에 나오는 말

- 첫 화면이 늦게 열릴 때: 동그라미와 "AI인 척하는 중…"(`site/index.html`의 `#load`)
- 이름을 찾는 동안: "AI들 답을 뒤지는 중……"(`src/app.mjs`). 8초가 넘으면 그만 기다린다.
- 서버나 저장소가 안 될 때: 받아 둔 이름으로 대신 보고 "지금 답을 못 꺼내서, 받아 둔 이름으로만 봤어요."라고 적는다. 그 이름도 없으면 "지금은 답을 못 꺼냈어요."(`src/more.mjs`의 `local`, `verdict`)
- 찾는 질문이 없을 때: "그 얘기는 아직 없어요. 다른 낱말로 찾아보세요."
- GenRank API가 안 될 때: 저장해 둔 지난 답을 쓰고 "이번 주 답을 아직 못 받아서, 지난번 답으로 봤어요."라고 적는다. 한 시간 안에는 다시 부르지 않고, 하루 60번까지만 부른다(`worker/ask.mjs`의 `refresh`).

## 올리기

Cloudflare Workers에 올린다. 화면은 모두 미리 만든 파일이고, 서버에서 도는 것은 `worker/ask.mjs`(이름 찾기)와 `worker/pick.mjs`(고른 말 적기) 둘이다.

```
SITE=https://내주소/ OPEN=1 npm run build
npx wrangler deploy
```

`worker/pick.mjs`는 한 판이 끝날 때 어떤 말을 골랐는지만 D1에 한 줄 적는다. 너무 어렵거나 억울한 얘기를 찾는 데 쓴다. 이름, IP, 기기 정보는 남기지 않고, 저장이 안 돼도 게임은 그대로 이어진다. 자기 계정에 올릴 때는 `npx wrangler d1 create mot-pick`으로 표를 담을 곳을 만들어 나온 번호를 `wrangler.jsonc`에 적고, `worker/tables.sql`을 한 번 돌린다. 받은 답을 D1에 넣을 때는 `node tools/store.mjs`로 만든 `raw/answers.sql`을 `npx wrangler d1 execute mot-pick --remote --file raw/answers.sql`로 돌리고, 서버가 새 주를 스스로 받게 하려면 `npx wrangler secret put GENRANK_API_KEY`로 키를 넣는다.

## 쓴 GenRank API

| 경로 | 쓰는 곳 |
|---|---|
| `GET /api/v2/runs` | 가장 최근에 다 잰 주 찾기 |
| `GET /api/v2/questions/{slug}/results` | 질문 137개에 AI 여섯이 한 답. 이름과 본문을 함께 보고 몇 곳이 말했는지 센다 |

`.github/workflows/week.yml`이 날마다 새 주를 확인한다. 새 주에 규칙과 안 맞게 된 얘기는 그 주만 빠지고, 답이 덜 모였으면 화면을 그대로 둔다. 저장소 비밀 값 `GENRANK_API_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`와 변수 `SITE`가 있어야 돈다.

## 말 셋과 난이도

- 맞는 말 하나: AI 셋 이상이 답한 이름. 동료가 아직 안 꺼낸 말로 바뀌기도 한다.
- 사람 말 둘: 사람이면 떠올리지만 그 주 AI 답 본문에 한 번도 안 나온 이름(`data/more.mjs`). 얘기마다 여럿이라 같은 얘기를 다시 만나도 보기가 달라진다.
- 세기(`data/level.json`): 얘기를 숨기고 다른 AI 둘에게 풀려서, 한 번이라도 속인 말을 뒤쪽 자리에 놓는다. 유명한 이름만 고르는 방법은 통하지 않게 재 가며 맞췄다.
- AI야 도와줘: 한 판에 한 번. 누르면 틀린 말 둘이 지워지고, AI에게 실제로 던진 질문과 AI의 답이 뜬다. 남은 말을 누르면 넘어간다. 누른 뒤에는 시간을 안 잰다.

## 폴더

- `data/`: 지어낸 대사(`talk*.mjs`, `human.mjs`, `more.mjs`), 난이도(`level.json`)와 세어 놓은 결과(`rounds.json`)
- `data/quote.json`: 실제 답에서 카드에 쓸 문장을 고를 때 뺄 것과 넣을 것. 고르는 기준은 `tools/quote.mjs`
- `api/`: `genrank.mjs` GenRank.com API를 부르는 곳, `said.mjs` 받은 답에서 이름 찾기
- `src/`: 화면. `more.mjs` 첫 화면 아래 칸, `app.mjs` 진행, `deal.mjs` 규칙, `gaze.mjs` 고개, `sound.mjs` 소리
- `worker/`: 서버. `ask.mjs` 적은 이름을 실제 답에서 찾기, `pick.mjs` 고른 말을 이름 없이 적기
- `tools/`: 받기(`week.mjs`), 세기(`table.mjs`, `rounds.mjs`), 질문별 쪽(`pages.mjs`), 그림과 글꼴 만들기. 그림을 다시 만들 때만 `npm install sharp`가 더 필요하다
- `tests/`: 규칙과 빌드 결과 확인

많이 말한 이름이 더 좋거나 더 팔린다는 뜻은 아니다. 출처: GenRank.com
