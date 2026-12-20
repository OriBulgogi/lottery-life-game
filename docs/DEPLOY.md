# 배포

서버 없이 돌아가는 정적 사이트다. `npm run build` 결과물인 `dist/` 폴더만 올리면 된다. 저장은 브라우저 localStorage만 쓰고, 환경 변수나 비밀 키는 없다.

- 빌드는 상대 경로(`base: "./"`)라서 도메인 루트든 하위 경로(`https://아이디.github.io/저장소/`)든 그대로 동작한다.
- 라이브러리(`vendor-*.js`)와 게임 코드(`index-*.js`)는 따로 묶여 있다. 이벤트만 고쳐 다시 배포하면 라이브러리는 브라우저 캐시를 그대로 쓴다.
- Node 22 (`.nvmrc`). 호스팅 서비스들이 이 파일을 읽는다.

## 배포 전 확인

```
npm run check     # 테스트 + 타입 검사 + 빌드
npm run preview   # dist/를 http://localhost:4173 으로 띄워 직접 확인
```

## 어디에 올릴까

어느 것이든 GitHub 저장소를 연결하면 `main`에 푸시할 때마다 자동으로 다시 배포된다. 설정 파일은 이미 들어 있다.

| 서비스 | 할 일 | 설정 파일 |
|---|---|---|
| **Cloudflare Pages** (추천: 무료, 빠름, 한국에서도 빠름) | Workers & Pages → Create → Pages → 저장소 연결. 빌드 명령 `npm run build`, 출력 폴더 `dist` | `public/_headers`, `.nvmrc` |
| **Vercel** | New Project → 저장소 Import. 나머지는 자동 | `vercel.json` |
| **Netlify** | Add new site → 저장소 연결. 나머지는 자동 | `netlify.toml`, `public/_headers` |
| **GitHub Pages** | 저장소 Settings → Pages → Source를 **GitHub Actions**로. 그다음부터 `main` 푸시마다 배포 | `.github/workflows/pages.yml` |

GitHub 없이 바로 올리려면 Cloudflare 계정으로 로그인한 뒤:

```
npm run deploy:cf   # 테스트·빌드 후 wrangler로 Cloudflare Pages 프로젝트 lotto-life에 업로드 (처음엔 로그인 창이 뜬다)
```

## 자동 검사 (GitHub Actions)

- `.github/workflows/ci.yml`: 푸시·PR마다 `npm ci` → `npm test` → `npm run build`. 테스트가 깨지면 빨간불.
- `.github/workflows/pages.yml`: `main` 푸시 때 테스트를 통과한 빌드만 GitHub Pages에 올린다. GitHub Pages를 안 쓰면 지워도 된다.

## 캐시·보안 헤더

`public/_headers`(Cloudflare·Netlify)와 `vercel.json`(Vercel)에 같은 규칙이 들어 있다.

- `/assets/*`는 1년 캐시 (파일 이름에 해시가 붙어서 안전).
- `index.html`은 매번 새로 받아서 새 배포가 바로 보인다.
- `nosniff`, `X-Frame-Options: SAMEORIGIN`, 카메라·마이크·위치 권한 차단.
