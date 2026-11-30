# @proginone/server

ProgInOne Go의 로컬 서버(Hono)입니다. 학습 콘텐츠(`content.db`)를 읽고, 학습 기록(`user.db`)을 쓰고, 웹 앱에 API(`/api/v1`)를 제공합니다.

JavaScript 앱의 서버를 복사해 시작했고([G-001](/docs/decisions.md#g-001-go-앱의-형태와-저장소-운영--확정)), 두 서버에서 겹치는 부분은 `ProgInOne/core`의 공통 패키지로 옮겼습니다(3차 분리). 이 앱에 남은 것은 시작 순서(`main.ts`), Go 앱 정보와 설정 확장, Go 언어 묶음(`language.ts`), 튜터 프로필, Go 실행(`/go`)입니다.

## 실행

```shell
pnpm content:build:dev   # 예시 과정(검토 전 문제 포함)으로 content/dist/content.db 만들기
pnpm dev                 # 개발 모드: http://127.0.0.1:4311, 데이터는 저장소의 .data/
pnpm start               # 프로덕션 모드: OS 표준 위치의 ProgInOne Go 폴더
```

자세한 내용은 [시작하기](/docs/guides/getting-started.md)를 참고하세요.

## 있는 것

- 과정·모듈·레슨 조회, 레슨 읽기 진행과 학습 시간
- 연습 세트(레슨, 복습, 약점, 단원 평가, 추가 연습)와 채점, 힌트, 정답 보기, 오답 노트, 신고
- 학습 엔진(`@proginone/learning-engine`): 숙련도, FSRS 복습, 오늘의 학습, 목표와 진도, 적응형 다음 문제
- AI 튜터와 기억(`@proginone/ai`, Go 튜터 프로필 `src/ai/tutor-profile.ts`)
- 설정, 백업·복원·초기화, `user.db` 마이그레이션, 로그, 단일 실행 잠금
- Go 실행(`/go`, G-002): 학습자 Go 찾기와 상태(`GET /go/toolchain`, `POST /go/toolchain/refresh`), `main.go` 하나의 자유 실행(`POST /go/run`), `gofmt`(`POST /go/format`). 실행기는 `@proginone/go-runner`, 서비스는 `src/services/go/go-service.ts`

문제는 이 저장소의 `@proginone/exercise-kit` 레지스트리로 검사하고 채점합니다. 공통 학습층(`@proginone/server-kit`, 3차 분리 2b)에는 `src/language.ts`의 `goLanguage()`로 넘깁니다.

- 실행이 필요한 문제는 `POST /attempts`가 먼저 문제 유형의 실행 계획을 학습자의 Go로 실행하고(`server` 실행 방식, `GoService.runPlan`) 그 결과로 채점합니다(G-003). 실행 결과는 저장하지 않습니다.
- 클라이언트가 보낸 실행 결과(`runResult`)는 무시하지 않고 400(`VALIDATION_RUN_RESULT_INVALID`)으로 거부합니다. 브라우저용 실행 계획(`/exercises/:id/run-plan`)은 열지 않습니다.
- 코드 초안 API(`/code-drafts/exercises/:id`, `/lessons/:id/example-drafts`)는 `implement_function`·`fix_bug`와 `lang="go"` 예제를 받습니다. 웹은 예제 초안을 씁니다.

## 아직 없는 것

- 웹의 코드 문제 초안과 연습 돌아보기 화면(서버 API는 공통 패키지에 있음)
- 프로젝트 화면, 러너 셸(`/sandbox/*`). 호스트는 `127.0.0.1`·`localhost`만 받습니다.
- 문제 템플릿 변형(content-cli가 아직 템플릿을 빌드하지 않음)

`user.db` 스키마와 마이그레이션은 JavaScript 앱과 같습니다(`@proginone/learner-store`). 실행 결과 열(`submissions.run_result_json`)과 프로젝트 표는 비어 있습니다.

## 먼저 읽을 파일

| 파일 | 내용 |
|---|---|
| `src/main.ts` | 시작 순서: 설정, 잠금, 마이그레이션, 콘텐츠, 서비스, HTTP |
| `src/language.ts` | 공통 학습층에 넘기는 Go 언어 묶음: 레지스트리, 서버 실행, 코드 초안 대상 |
| `src/config/app.ts` | Go 앱 정보(`ProgInOne Go`, 포트 4311, 웹 개발 5174)와 설정 확장(`goPath`). 설정 읽기 자체는 `@proginone/server-kit/config` |
| `@proginone/server-kit` | 설정·로그·실행 잠금·HTTP 보안과 오류·설정·백업·초기화·AI 제공자(공통 패키지, 3차 분리 2a) |
| `@proginone/server-kit/app` 등 | content.db 읽기, 학습·연습·복습·튜터 서비스, 앱 구성과 라우트(공통 패키지, 3차 분리 2b). Go 앱은 `extensions.apiRoutes`로 `/go`를 더함 |
| `@proginone/learner-store` | `user.db` 스키마·마이그레이션·저장소 함수(공통 패키지, 3차 분리 1단계). 새 마이그레이션은 core에서 만듭니다 |
| `src/test/content-fixture.ts` | Go 앱 통합 테스트용 `content.db` |
