# KECA 홈페이지

한국교육컨설팅협회(KECA) 소개 사이트입니다. 주소는 https://keca.ai.kr 이고, `www.keca.ai.kr` 로 들어오면 `keca.ai.kr` 로 넘깁니다.

지금은 1단계입니다. 협회 소개, 교육프로그램 소개, 자격제도 안내만 있고 DB 와 로그인이 없습니다. 회원가입, 결제, 관리자 같은 기능은 빼 두었고 `Documents/` 에 다시 넣는 방법을 적어 두었습니다.

## 들어 있는 것

| 화면 | 주소 |
| --- | --- |
| 첫 화면 | `/` |
| 협회 소개 (비전, 연혁, 조직, 오시는길, 실적, 회원 혜택) | `/about/...` |
| 교육프로그램 목록과 상세 | `/programs`, `/programs/<slug>` |
| 전문가 과정 | `/expert` |
| 자격제도 안내 (취득 절차, 검정 기준, 온라인 시험, 수료 현황) | `/certification/...` |
| 약관, 개인정보처리방침 | `/terms`, `/privacy` |

바깥으로 나가는 링크는 두 가지입니다.

- 자격증 발급: https://cert.keca.ai.kr (메뉴와 자격 안내 화면에 있습니다)
- 온라인 자격시험: https://keca-test-system.vercel.app

문의는 메일(`info@keca.or.kr`)로 받습니다.

## 구조

Next.js 16 을 정적 사이트로 빌드하고(`out/`), Cloudflare Worker 가 그 파일을 그대로 내보냅니다. 서버에서 도는 코드는 `www` 주소를 넘기는 몇 줄뿐입니다.

```
src/app/            화면 (App Router)
src/components/     공통 부품 (머리말, 꼬리말, 메뉴)
src/data/programs.ts  교육프로그램과 분류 데이터. 내용을 고치려면 이 파일을 고칩니다
src/lib/content.ts  위 데이터를 화면에 넘기는 함수
src/lib/site.ts     사이트 주소, 자격증 발급 주소, 문의 메일
src/lib/navigation.ts  메뉴
worker/index.js     Worker (www → keca.ai.kr)
public/_headers     보안 응답 헤더
wrangler.jsonc      Cloudflare 배포 설정
test/               Worker 테스트
Documents/          빠진 기능과 다시 넣을 때 필요한 것
```

`legacy/`, `todo-app/`, `docs/`, `scripts/` 는 예전부터 있던 자료이고 사이트 빌드에 쓰이지 않습니다.

## 내 컴퓨터에서 실행

Node 24 가 필요합니다. 환경변수나 키는 필요 없습니다.

```sh
npm ci
npm run dev        # http://localhost:3000 (고치면 바로 반영)
npm run preview    # 빌드한 뒤 실제 Worker 와 같은 방식으로 띄움 (http://localhost:8787)
```

올리기 전에 돌리는 검사:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

## 배포

`main` 에 올라오면 GitHub Actions(`.github/workflows/deploy.yml`)가 검사, 빌드, 배포를 차례로 합니다. PR 에서는 검사와 빌드만 합니다.

- Cloudflare 계정: IRUM.AI.KR
- Worker 이름: `keca-web`
- 손으로 배포할 때: `npm run deploy` (wrangler 로그인이 돼 있어야 합니다)

### 필요한 비밀값

| 이름 | 넣는 곳 | 내용 |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | GitHub 저장소 Secrets | IRUM.AI.KR 계정의 Workers Scripts 편집, keca.ai.kr 존의 Workers Routes 편집 권한. Cert-System 저장소에 넣은 토큰과 같은 권한입니다 |

Worker 에 넣는 secret 은 없습니다.

## 도메인 연결

처음 한 번만 합니다. 배포된 `keca-web` Worker 가 workers.dev 주소에서 정상인지 확인한 뒤, `wrangler.jsonc` 맨 아래의 `routes` 주석을 풀고 `main` 에 올립니다.

```jsonc
"routes": [
  { "pattern": "keca.ai.kr", "custom_domain": true },
  { "pattern": "www.keca.ai.kr", "custom_domain": true }
]
```

Cloudflare 가 두 주소의 DNS 레코드와 인증서를 만듭니다. keca.ai.kr 의 메일 레코드(MX, SPF, DKIM, DMARC, `cf-bounce`, `mail`, `autodiscover`, `autoconfig`)는 건드리지 않습니다.

## 비밀값 주의

이 저장소는 공개입니다. 키, 비밀번호, `.env` 파일을 커밋하지 마세요. 예전에 커밋됐던 키는 파일을 지웠지만 git 이력에 남아 있으므로 재발급으로 무효화해야 합니다(`Documents/04-발급할-키와-외부-설정.md`).
