# 로또 1등에 당첨된다면 — 프로젝트 컨텍스트

"로또 1등에 당첨된다면 어떻게 살까"를 해보는 웹 인생 시뮬레이션. 전체 설계는 [docs/DESIGN.md](docs/DESIGN.md)에 있다. 작업 전에 먼저 읽을 것.

## 사용자가 정한 컨셉 (바꾸지 말 것)

- 참고 사이트를 그대로 따라 하지 않는다. 컨셉은 "로또 1등에 당첨된다면".
- 성인으로 시작 (나이대·직업·형편을 고름). 퇴근길에 산 복권이 **시작하자마자 무조건 1등** (추첨 연출은 긴장감 있게, 마지막 공에서 뜸 들이기).
- 당첨 후의 삶(주식, 부동산, 플렉스, 사업, 예금, 골고루)과 **중요한 갈림길은 플레이어가 직접 고른다.**
- 테크를 고르면 테마(예: 주식 공격~안전형)도 고르고, 메인 화면에 대표 종목과 수익률이 잘 보이게 한다. 큰 등락은 화면을 가리지 않는 지나가는 알림으로.
- 개그 요소와 세분화된 인생 변곡점(이벤트 체인), 복권 갤러리 뻘글을 넉넉히.
- 인생 화면(그래프·자산·기록)이 가려지지 않게: 전체 화면 연출은 변곡점 컷신뿐. 질문은 모두 **반투명 배경의 가운데 팝업**(`QuestionPopup`)이고, "잠시 내려 두기"(바깥 클릭·Esc)로 아래 알약으로 접어 메인 화면(행동 포함)을 쓸 수 있다. 질문이 떠 있는 동안(내려 둬도) 시간은 멈춘다.
- **질문은 연달아 나오지 않는다.** 한 번에 하나, 질문 사이 `pacing.minGap`~`maxGap`년(지금 2~4년). 1배속 1년 = 40초라서 4배속이면 20~40초마다 질문 하나. 정기 질문(`type: "pause"`, 회사·비밀·몇 년 후 등)과 `next`로 이어지는 사건도 다음 질문 차례에 하나씩 나온다. 예외: `inline: true`(테마 고르기처럼 같은 팝업에서 바로 이어짐), `urgent: true`(파산처럼 간격 무시).
- PC(폭 1100px 이상, `useWide()`)는 참고 사이트처럼 위 한 줄 바 + 3단 대시보드: 왼쪽(당첨 확인서·상태·순자산) / 가운데(올해의 초점·인생 그래프·올해 할 일·인생 기록) / 오른쪽(자산·복권갤·인생 연표). 질문은 숫자키로 고른다. 색·글꼴은 우리 것(어두운 테마)을 쓴다. 휴대폰 배치는 따로.
- **밸런스 (2026-12-19 정함)**: 전략별 "죽을 때 당첨금보다 늘어남" 확률은 예전 순위를 유지한 채 예전의 약 70%. 무난한 선택(중립 주식·부동산·예금·골고루) ≈ 65~70%, 위험할수록 낮다. 물가(`lottery.json` `economy.inflation`)가 생활비·사치비·월급·연금을 올린다. 투자 비중이 30% 이상이면 악재(`omen: "bad"`) 약 2배, 플렉스를 고르면 호재(`omen: "good"`)와 성공 확률 약 2배 (`lottery.json` `luck`, 배수는 실제 체감 횟수가 2배가 되게 3 / 2.7). 수치를 바꾸거나 이벤트를 많이 넣으면 `npm run balance`로 다시 재고 `docs/BALANCE.md`를 확인한다 (종목 `mean`으로 맞춘다).
- 톤: 10·20대가 재밌어할 자극·밈·사이다 (연애, SNS, 덕질, 가챠, 코인, 숏폼, 참교육). 실존 인물·브랜드 흉내는 피한다.
- 매번 같은 글·결과가 나오지 않게: `text`/`result`는 여러 버전 배열, 선택지는 `outcomes`로 결과를 여러 개. 플레이어 행동(`actions.json`)으로 해마다 직접 무언가를 할 수 있다.

## 지켜야 할 원칙

- **로직과 연출 분리.** `src/engine/`은 React·DOM을 import하지 않는 순수 TypeScript. 엔진은 `EngineEvent`만 내보내고, 화면은 `src/director/`의 큐가 받아 재생한다.
- **내용은 데이터로.** 이벤트 추가·수정은 `src/data/events.json`, 확률·당첨금은 `src/data/lottery.json`, 시작 선택지는 `src/data/setup.json`. 엔진 코드를 바꾸지 않는다.
- **돈 단위는 만 원.** 화면에 보일 때만 `formatWon()`으로 바꾼다.
- **시드 결정성.** 난수는 `src/engine/random.ts`의 시드 RNG만 쓴다 (선택지의 확률 결과 포함). 같은 시드 + 같은 선택 = 같은 인생.
- **컷신 중 시간 정지.** 큐가 비어 있을 때만 1년이 흐른다.
- 컷신 프리셋은 `src/director/animations.ts`. Lottie/Rive 파일이 생기면 프리셋에 `src`를 달고 `src/assets/animations/`에 넣는다.
- 한국어 조사 "(으)로"는 `withRo()`를 쓴다.

## 명령어

- `npm run dev` — 개발 서버
- `npm test` — 엔진 테스트 (vitest)
- `npm run balance` — 전략·테마마다 300판 돌려 `docs/BALANCE.md` 생성
- `npm run build` — 타입 검사 + 빌드 (`dist/`가 배포물)
- `npm run check` — 테스트 + 빌드 (배포 전에), `npm run preview` — 빌드 결과를 4173 포트로 확인
- 배포 방법·호스팅별 설정은 [docs/DEPLOY.md](docs/DEPLOY.md). 정적 사이트, 상대 경로 빌드(`base: "./"`)라 라우터를 넣으면 다시 확인할 것.

## 이벤트 스키마 요약

`id`, `minAge`, `maxAge`, `probability`(해마다 확률), `condition`, `animation`, `title`, `text`, `effect`(먼저 적용), `choices[]`, `type: "pause"`(조건이 맞으면 반드시 나오는 멈춤 질문), `repeatable`, `display: "toast"`(지나가는 알림), `manual: true`(`next`로만 나옴), `turning: true`(변곡점, 이것만 전체 화면 컷신), `omen: "good" | "bad"`(호재·악재, 운 배수를 받음). `text`는 문자열 또는 여러 버전 배열.

- condition: `employed: false`, `flags`, `anyFlags`, `notFlags`, `sex`, 숫자 지표 비교 `"cash": ">=10000"` (지표: netWorth, cash, debt, lifestyle, followers, safe, stocks, realEstate, business, flex, stockReturn(%), health, happiness, relations, yearsSinceWin, age, investedPct(%), flexPct(%))
- effect: `health`/`happiness`/`relations`(증감), `cash`(만 원), `cashRand: [최소, 최대]`, `cashPct`(현금 비율), `theme`(`{"stocks": "aggressive"}`, invest보다 먼저), `invest`/`sell`/`change`(`safe`·`stocks`·`realEstate`·`business`·`flex` 비율), `lifestyle`(연 사치비), `followers`, `job: "quit" | "resume"`, `addFlags`, `removeFlags`
- choice: `label`, `condition`(맞을 때만 보이는 "✨ 지금만" 선택지, 조건 없는 선택지가 하나는 있어야 함), `effect`, `result`(문자열 또는 배열), `next`, `gamble: { chance, success, fail }`, `outcomes: [{ weight, effect, result, tone, next, post }]` (`post`: 복권갤에 내 글)
- 행동: `src/data/actions.json` `{ id, emoji, label, desc, condition, outcomes }`. 해마다 각각 한 번, 시간은 흐르지 않음.
- 테마·종목은 `src/data/themes.json`, 복권갤 뻘글은 `src/data/posts.json` (`{job}` `{age}` `{prize}` `{years}` 치환).
