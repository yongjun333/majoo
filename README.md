# 마주 (Majoo)

좋아요·댓글·팔로워 수 없는 사진 전용 SNS. 7일 연속 "관심 등록"을 해야 팔로우/메시지가 열려요.

Next.js(App Router) + Cloudflare D1(데이터베이스) + R2(사진 저장소) + Workers(배포).

## 로컬 개발

```bash
npm install
npm run dev
```

`next dev`를 실행하면 `initOpenNextCloudflareForDev()`가 로컬 D1/R2를 자동으로 흉내 내줘요
(Miniflare). 실제 Cloudflare 계정 없이도 `http://localhost:3000`에서 바로 테스트할 수 있어요.

로컬 DB에 테이블을 만들려면 한 번은 마이그레이션을 적용해야 해요:

```bash
npx wrangler d1 migrations apply majoo-db --local
```

## Cloudflare에 배포하기

### 1. 처음 한 번만 하는 설정

```bash
npx wrangler login
```

D1 데이터베이스 만들기:

```bash
npx wrangler d1 create majoo-db
```

명령 결과로 나오는 `database_id`를 `wrangler.jsonc`의
`d1_databases[0].database_id`에 붙여넣으세요.

R2 버킷 만들기:

```bash
npx wrangler r2 bucket create majoo-uploads
```

마이그레이션을 운영 DB에 적용하기:

```bash
npx wrangler d1 migrations apply majoo-db --remote
```

(선택) 관리자 지정: `wrangler.jsonc`의 `vars.ADMIN_NICKNAME`에 본인 닉네임을 적어두면
그 계정만 `/admin/reports`에 들어갈 수 있어요. 비워두면 가장 먼저 가입한 계정이 자동으로 관리자가 돼요.

### 2. 배포

```bash
npm run cf:deploy
```

끝나면 `https://majoo.<계정서브도메인>.workers.dev` 같은 주소가 나와요. 그 주소로 폰에서 바로 접속하면 돼요.

### 3. 이후 업데이트

코드를 고치고 GitHub에 푸시한 뒤 `npm run cf:deploy`만 다시 실행하면 돼요.
(GitHub 저장소와 Cloudflare를 연결해서 push할 때마다 자동 배포되게 설정할 수도 있어요 —
Cloudflare 대시보드의 Workers & Pages → Create → "Connect to Git"에서 이 저장소를 선택하세요.)
