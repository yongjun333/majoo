# 마주 (Majoo)

좋아요·댓글·팔로워 수가 없는 사진 전용 SNS입니다.

## 왜 만들었나

기존 SNS는 숫자 비교와 무분별한 연결이 피로를 만든다고 봤습니다. 그래서 **보는 것은 무제한으로 열어 두고, 관계를 맺는 행동만 시간을 들여야 열리게** 설계했습니다.

## 핵심 규칙과 설계 판단

- **관심 등록 7일 → 팔로우·메시지 해제**: 같은 사람에게 7일 연속 "관심 등록"을 해야 그 사람에 한해 팔로우와 메시지가 열립니다.
- **악용 방지**: 처음에는 "프로필을 7일 방문하면 해제"를 검토했지만, 여러 사람을 동시에 방문해 한꺼번에 누적할 수 있다는 문제가 있었습니다. 그래서 관심 등록을 **하루 1회(전체 합산)** 행동으로 만들어, 한 번에 한 사람에게만 시간을 쓰도록 했습니다.
- **반응 구조 배제**: 댓글, 좋아요, 팔로워 수 노출은 처음부터 만들지 않았습니다.
- **운영 기능**: 차단(차단하면 상대 사진도 보이지 않음), 사진 신고, 관리자 신고 검토 화면이 있습니다.

## 기술

| 영역 | 사용 기술 |
|---|---|
| 프론트·서버 | Next.js (App Router, TypeScript), API Routes |
| 데이터베이스 | Cloudflare D1 (SQLite), SQL 마이그레이션 (`migrations/`) |
| 파일 저장 | Cloudflare R2 |
| 배포 | Cloudflare Workers (OpenNext) |
| 개발 방식 | Claude Code로 구현, 기획·규칙 설계·검수는 직접 |

데이터 모델은 사용자, 게시물, 팔로우, 세션, 메시지, 관심 등록, 해제 기록, 차단, 신고 테이블로 구성됩니다. 기능은 ORM 없이 prepared statement 기반 SQL로 작성했습니다.

---

# 개발·배포 방법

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
