# apps/web

ProgInOne Go의 웹 앱(React SPA)입니다. JavaScript 앱의 `apps/web`을 복사한 뒤 코드 실행 화면을 걷어 냈고([G-001](/docs/decisions.md#g-001-go-앱의-형태와-저장소-운영--확정)), Go 실행 화면을 새로 붙이고 있습니다([G-002](/docs/decisions.md#g-002-go-코드-실행과-채점--확정)).

## 실행

- 개발: 루트에서 `pnpm dev`를 실행하면 서버(`:4311`)와 Vite(`:5174`)가 함께 뜹니다. 브라우저에서 `http://127.0.0.1:5174`를 엽니다. Vite는 `/api`를 `4311` 서버로 넘기고, 서버가 `.data/dev-session.json`에 쓴 세션 토큰을 페이지에 넣습니다. JavaScript 앱(`:5173`, `:4310`)과 함께 띄울 수 있습니다.
- 프로덕션: `pnpm build` 뒤 `pnpm start`. 서버가 `apps/web/dist`를 `http://127.0.0.1:4311`에서 제공합니다.

## 구성

| 위치 | 내용 |
|---|---|
| `src/routes/` | TanStack Router 파일 라우트. `routeTree.gen.ts`는 Vite 플러그인이 만듭니다. web-kit으로 옮긴 화면의 라우트는 그 화면을 부르는 얇은 파일입니다 |
| `@proginone/web-kit` | core 3차 분리로 옮긴 공통 부분: 기반층(3a: API 조회·변경, 코드 초안, lib, 셸 조각, 공통 화면 CSS)과 화면(3b-1: 설정·목표·AI 설정·데이터·단축키 도움말·앱 머리글, 연습 공통 조각 / 3b-2: 대시보드·개념·복습·단원 평가·튜터·온보딩·과정 화면 / 3b-3: 연습 세트·문제, 레슨 읽기, 학습 화면). 앱 이름은 `__root.tsx`의 `WebKitProvider`로 넘깁니다 |
| `src/language/web-language.ts` | 공통 화면에 넘기는 Go 언어 묶음(`GO_WEB_LANGUAGE`: 유형 이름·렌더러 묶음·코드 유형·초안 변환·채점 체크 문구, 서버 실행, 레슨 실행 예제, 코드 강조 언어, 과정 언어 이름, 문구)과 확장(`GO_WEB_EXTENSIONS`: 설정 > Go 실행 환경, Go 단축키). `__root.tsx`의 `WebLanguageProvider`로 넘깁니다. 렌더러와 실행 예제는 첫 화면 번들에 넣지 않도록 `lazy-parts.tsx`에서 지연 로드합니다 |
| `src/app/` | 앱 머리글, Tailwind 설정(`@source`로 web-kit 클래스 포함), 이 앱에만 있는 화면 CSS(`ai.css`) |
| `src/features/lesson-reader/` | 레슨의 Go 실행 예제(`RunnableExampleBlock.tsx`). 레슨 본문과 학습 화면은 web-kit입니다 |
| `src/features/practice/` | 이 저장소의 문제 유형: 모델(`exercise-model.ts`)과 렌더러(`exercise.tsx`). 연습 세트·문제 화면은 web-kit입니다 |
| `src/test/` | jsdom 설정과 가짜 API 데이터 |

## 문제 유형

`src/features/practice/exercise-model.ts`가 이 앱의 문제 유형 모델(공개 스펙 읽기, 처음 답, 제출 가능 여부)이고, `exercise.tsx`가 렌더러를 고릅니다. 둘 다 언어 묶음으로 web-kit 연습 화면에 넘어갑니다. 공개 스펙 스키마는 채점 레지스트리 없이 `@proginone/exercise-kit/public`에서 읽습니다. 확신도·힌트·피드백 위젯은 공통 패키지 `@proginone/exercise-ui`에서 받습니다.

| 유형 | 렌더러 | 결정 |
|---|---|---|
| `mcq_single`, `mcq_multi`, `true_false` | 공통 선택형 렌더러(`@proginone/exercise-ui`) | JS D-096 |
| `predict_output` | `PredictOutput.tsx`: 출력 적기 또는 결과 고르기 | G-003 |
| `implement_function` | `ImplementFunction.tsx`: Go 에디터, 확인하는 사례, gofmt, 프로그램은 실행 | G-003 |
| `fix_bug` | `ImplementFunction.tsx`에 버그 증상과 버그 있는 코드를 넘김 | G-005 |
| `fill_blank` | `FillBlank.tsx`: 코드 안 빈칸 | G-005 |
| `find_bug_line` | `FindBugLine.tsx`: 줄과 원인 고르기(실행 버튼 없음) | G-006 |
| `parsons` | `Parsons.tsx`: 코드 조각 놓기, 중괄호 깊이로 자동 들여쓰기 | G-006 |

채점은 서버가 합니다. 코드를 실행해야 하는 유형은 서버가 학습자의 Go로 실행해 채점하고(G-003), 웹은 실행 결과를 보내지 않습니다. "정답 보기"와 오답 노트·돌아보기의 "내 답"은 서버가 만든 보기를 `parts.tsx`의 `SolutionContent`로 그립니다.

## Go 실행

- `src/features/go/`: `/go` API(`api.ts`), 실행 결과 표시(`RunOutput.tsx`), 실행이 멈춘 이유와 가상 시간 안내(`messages.ts`), Go 에디터 언어(`language.ts`: `@codemirror/lang-go`, 탭 들여쓰기, 서버 `gofmt`)
- 레슨의 실행 예제 `src/features/lesson-reader/RunnableExampleBlock.tsx`: 예측 후 실행, 코드 수정과 "gofmt로 정리", 컴파일 오류 줄 표시. 고친 코드는 초안으로 이 브라우저와 서버에 저장하고 다시 열 때 복원합니다(`@proginone/web-kit/drafts`, JS D-063. Go 코드는 `main.go` 한 파일: `src/features/drafts/go-draft.ts`)
- 코드 문제(`implement_function`·`fix_bug`)의 코드도 같은 방식으로 연습 세트 문제마다 초안을 둡니다. 같은 문제가 다른 세트(복습)에 나오면 처음 코드에서 시작합니다
- 에디터(`GoEditor.tsx`)는 처음 "코드 수정"을 누를 때 불러와 첫 화면 번들에 들어가지 않습니다
- 자동 완성(설정 > 학습 방식, 기본 꺼짐): lang-go의 스니펫·지역 이름에 더해 `src/features/go/completions.ts`의 Go 키워드, 미리 선언된 타입·함수, 표준 패키지 멤버(`fmt.Println` 등)를 한국어 설명과 함께 제안합니다. 문자열과 주석 안에서는 제안하지 않습니다
- 설정 > Go 실행 환경(`src/routes/settings/go.tsx`): 찾은 Go, 설치 안내, 다시 찾기

## 걷어 낸 것

JavaScript 앱에서 다음을 뺐습니다. 서버에도 해당 API가 없습니다.

- 러너(샌드박스 iframe), 브라우저 코드 실행·콘솔·미리보기. Go 실행 예제는 서버에서 실행하는 새 구현입니다
- 직접 써 보기(`TryIt`), 프로젝트 화면
- JS 문제 유형 렌더러(`@proginone/exercise-kit-ui`), 코드 에디터와 문제·작업 패널 나누기
- 단축키 도움말의 실행·포맷 항목
- `MdnLink` 컴포넌트. 개념의 참고 문서 링크는 "참고 문서"로 표시합니다

## 규칙

- 웹은 학습 엔진(`@proginone/learning-engine`)에 의존하지 않습니다. 학습 판단은 서버가 합니다(ESLint 규칙).
- 웹은 서버 코드를 직접 가져오지 않습니다. API 타입은 `@proginone/shared`로 공유합니다(dependency-cruiser 규칙).
- 레슨 트리와 AI 출력은 신뢰할 수 없는 입력입니다. 모르는 노드는 그리지 않고, 링크는 http(s)와 앱 안 경로만 허용하며, raw HTML 경로가 없습니다.
- 첫 화면 번들 예산은 `pnpm check:bundle`이 확인합니다(JavaScript 앱과 같은 예산).
