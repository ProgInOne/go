# Go 기초 인터페이스·오류와 동시성 AI 교차 검토 기록 (2026-12-23)

예시 과정 `go-basics`의 모듈 9(인터페이스와 오류)·모듈 10(동시성) 콘텐츠를 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.
기계 검증은 검토자가 직접 실행해 확인했고, 검토는 의미 품질(사실 정확성, 정답 하나, 힌트 단계, 개념·오개념 연결, 체크 일관성, 동시성 교수 내용의 정확성, 레슨 본문)에 집중했습니다.
1차 검토에서 9개 항목의 수정이 필요하다고 판정했고, 작성자가 모두 고쳐 커밋(`2d9efbc`)한 뒤 다시 읽어 확인하고 **승인**했습니다. 검토자는 콘텐츠 파일을 고치지 않았습니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2026-12-23
- 판정: **승인**
- 관련 문서: [Go 기초 커리큘럼](/docs/design/go-curriculum.md), [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-004](/docs/decisions.md#g-004-소스-구조-검사--확정), [G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정), [G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정), [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [이전 검토 기록](/docs/reviews/2026-12-23-maps-strings-structs-review.md)

## 검토 범위와 방법

| 대상 | 파일·항목 |
|---|---|
| 모듈 9 개념·오개념 | `content/concepts/go-09-interfaces.yaml`(9개), `content/misconceptions/go-09-interfaces.yaml`(18개) |
| 모듈 9 레슨 3개 | `interfaces`, `errors`, `wrapping`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 33개(본문 check 3개 포함) |
| 모듈 10 개념·오개념 | `content/concepts/go-10-concurrency.yaml`(9개), `content/misconceptions/go-10-concurrency.yaml`(18개) |
| 모듈 10 레슨 3개·평가 | `goroutines`, `channels`, `select`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 33개(본문 check 3개 포함), `concurrency-review`의 `lesson.yaml`·`lesson.mdx`, 문항 21개(통합 담당자가 더한 모듈 9 문제 9개 `013`~`021` 포함) |
| 통합 변경 | `content/concepts/go-09-interfaces.yaml`의 모듈 8 선수 개념 2건(`go.method.receivers`), `content/courses/go-basics/course.yaml`(`modules`에 `interfaces`·`concurrency` 추가), 모듈 9~10 `module.yaml`, `content/.generated/predict-expected.json`, `content/.published-slugs.txt` |
| 브랜치 변경 | 브랜치 `content/go-basics-g4` HEAD `2d9efbc`을 `origin/develop`과 비교(모듈 9~10 전체 110개 파일 추가, 수정 후 변경 12개 파일) |
| 수정 후 변경 | 커밋 `2d9efbc`: 1차 지적 9건을 반영한 파일 12개(문제 7개, 레슨 MDX 4개, 오개념 1개) |

검토 절차:

1. 작성 대화를 보지 않고, `origin/develop` 기준 변경 diff와 위 파일 전부, 모듈 1~8의 기존 레슨·문제(문체와 구조 비교), concept·misconception 파일, [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), G-001~G-007, [Go 기초 커리큘럼](/docs/design/go-curriculum.md), 이전 검토 기록, `packages/exercise-kit/src/source.ts`(소스 검사 규칙)와 `types/fix-bug.ts`(토큰 편집 거리), `types/parsons.ts`, `types/find-bug-line.ts`, `types/predict-output.ts`, `types/fill-blank.ts`, `types/mcq.ts`, `types/true-false.ts`, `code-checks.ts`(채점·하네스 의미)를 읽었습니다.
1. 문제 87개마다 문장·보기·힌트 3단계·해설이 Go 1.27.3 사실과 맞는지, 정답이 하나로 정해지는지, 힌트가 정답을 너무 일찍 드러내지 않는지, 코드 문제의 체크가 문장이 요구한 기술을 실제로 확인하는지, 증상(`bugDescription`·`symptom`)이 실제 실행 결과와 맞는지 봤습니다. `fix_bug`는 모범 답안의 토큰 편집 거리를 `types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 규칙으로 계산해 `maxEditDistance`와 비교했습니다.
1. 동시성 교수 내용은 예제·문제의 출력이 결정적인지, 교착·경쟁·누수가 없는지, 스케줄링·순서·채널·`select`·뮤텍스에 대한 모든 서술이 Go 1.27.3과 러너(`packages/go-runner`)의 실제 동작(교착 검출 포함)에 맞는지 확인했습니다.
1. 개념 18개의 요약·정의·`doc` URL·선수 관계(통합자가 더한 모듈 8 링크 포함, 뒤 모듈 참조 여부)·`remediation.lessonSection`을 확인하고, 레슨 MDX 7개(평가 포함)의 절 순서(레슨 12개 절, 평가 4개 절), `lesson.yaml` 목표와의 대조, 실행 예제, `Pitfall`과 주 개념 오개념의 대응, 한국어 문체, 원시 HTML 여부를 봤습니다. 개념·오개념·Pitfall·ConceptLink·InlineExercise·평가 `reviewed` 개념의 참조 무결성은 스크립트로 대조했습니다.
1. 저장소 밖 임시 폴더(`mktemp -d`)에서 `go1.27.3`으로 아래 표의 코드를 직접 컴파일·실행해 문장과 실제 동작·오류 메시지를 대조했습니다. 레슨 `RunnableExample` 18개는 모두 추출해 `gofmt` 여부를 확인하고 실제로 실행했으며, 동시성 예제 9개는 각각 10번씩 반복 실행해 출력이 같은지 확인했습니다.
1. `pnpm content:check`, `pnpm content:check:run`, `pnpm content:check:run --frozen`, `pnpm content:report`를 직접 실행해 결과를 확인했습니다. 검토자는 콘텐츠·도구 파일을 수정하지 않았고 생성 파일도 바뀌지 않았습니다. (`content:check:run`은 기대값 파일을 갱신할 수 있으므로 실행 뒤 `git status`로 변경이 없음을 확인했습니다.)
1. 수정 뒤 작성자가 고친 파일 12개(`2d9efbc`)를 모두 다시 읽어 1차 지적 9건이 반영됐는지 확인하고, `fix_bug` 토큰 거리와 `content:check`·`content:check:run --frozen`·`content:report`를 다시 실행했습니다.

### 자동 검사 실행 결과 (수정 후)

| 검사 | 결과 |
|---|---|
| `pnpm content:check` | 오류 0개, 경고 0개 |
| `pnpm content:check:run --frozen` | 실행 검증(go1.27.3): 예제 87/87, 출력 예측 52/52, 코드 작성 167/167, 버그 줄 찾기 17/17, 줄 순서 25/25 통과(106,082ms), 오류 0개·경고 0개, 기대값 파일 최신 상태 확인 |
| `pnpm content:report` | 단원 35개, 승인 문제 391개, 기준 미달 단원 0개, 기준 위반 0건. 모든 단원 `✓`(모듈 9~10 레슨 각각 승인 10개·유형 8종·난이도 2/3/3/2, `concurrency-review` 출제 20/풀 21·유형 9종·난이도 5/8/6/2) |
| `fix_bug` 모범 답안 토큰 편집 거리 | 모듈 9~10 13개 모두 `maxEditDistance` 이하(수정 후 `fix-close-too-early` 8 ≤ 10) |
| 작업 트리 | 검토 기록 파일 외 변경 없음(`content:check:run --frozen`이 생성 파일을 바꾸지 않음) |

`fix_bug` 모범 답안 토큰 편집 거리(`types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 규칙으로 계산):

| 문제 | 모범 답안 거리 | `maxEditDistance` | 판정 |
|---|---|---|---|
| `go-basics.interfaces.interfaces.fix-interface-signature` | 2 | 8 | 통과 |
| `go-basics.interfaces.interfaces.fix-assert-without-ok` | 7 | 14 | 통과 |
| `go-basics.interfaces.errors.fix-error-compare` | 4 | 8 | 통과 |
| `go-basics.interfaces.errors.fix-return-error` | 12 | 25 | 통과 |
| `go-basics.interfaces.wrapping.fix-wrap-percent-w` | 1 | 4 | 통과 |
| `go-basics.interfaces.wrapping.fix-unwrap-chain` | 22 | 24 | 통과 |
| `go-basics.concurrency.goroutines.fix-go-call` | 2 | 4 | 통과 |
| `go-basics.concurrency.goroutines.fix-waitgroup-done` | 6 | 8 | 통과 |
| `go-basics.concurrency.channels.fix-len-cap-order` | 2 | 4 | 통과 |
| `go-basics.concurrency.channels.fix-multiple-close` | 8 | 12 | 통과 |
| `go-basics.concurrency.select.fix-select-send` | 4 | 6 | 통과 |
| `go-basics.concurrency.select.fix-timeout-duration` | 2 | 4 | 통과 |
| `go-basics.concurrency.concurrency-review.fix-close-too-early` | 8 | 10 | 통과(지적 5 반영) |

### 실행·컴파일로 확인한 내용

| 확인한 코드 | 결과 (go1.27.3) | 쓰인 곳 |
|---|---|---|
| `var err error = errors.New("값이 너무 커요"); err == "값이 너무 커요"` | `cannot convert "값이 너무 커요" (untyped string constant) to type interface{Error() string}` | 수정 후 `02-errors` 레슨 38행·Pitfall 178행, `fix-error-compare` 해설 50행과 일치 |
| `var err error; var s string = "x"; err == s` | `invalid operation: err == s (mismatched types error and string)` | 수정 후 `02-errors` 레슨 38행·Pitfall 178행·`go.mc.error-is-string`의 "문자열 변수" 서술과 일치 |
| `var target *ValidationError; errors.As(err, target)` | 컴파일됨, 실행 시 `panic: errors: target must be a non-nil pointer` | 수정 후 `03-wrapping` 레슨 71행과 일치 |
| `func maker() int { return 7 }` 안에서 `go maker()` | 컴파일·실행됨(반환값은 버려짐) | 수정 후 `01-goroutines` 레슨 32행과 일치 |
| `fix-waitgroup-done` 버그 코드 | `fatal error: all goroutines are asleep - deadlock!`, 종료 코드 2(`go-runner` 테스트도 같은 `fatal`·2 기대) | 수정 후 `fix-waitgroup-done` 지문 9행·`bugDescription` 11행·해설 76행과 일치 |
| `fix-close-too-early` 버그 코드 / 고친 코드 | 버그: `panic: send on closed channel`; 고친 코드: `10`, `20`, `30` | 증상 문장과 일치, 토큰 거리 8 ≤ 10 |
| `fix-multiple-close` 버그 코드 15회 실행 | 매번 panic(15회 모두 `panic: send on closed channel`, 일부는 출력 전에 `30`을 먼저 출력하고 panic) | 수정 후 해설 82행이 두 panic 경우를 모두 서술해 일치 |
| 버퍼 채널 `ch := make(chan int, 1); ch <- 7; close(ch)` 뒤 두 번 수신 | `7 true`, 다음 `0 false` | 수정 후 `02-channels` 레슨 60행·예제와 일치 |
| `fix-interface-signature` 버그 코드 | `cannot use Dog{} (value of struct type Dog) as Speaker value in variable declaration: Dog does not implement Speaker (wrong type for method Speak)` | `bugDescription`의 `Dog does not implement Speaker`와 일치 |
| `fix-go-call` 버그 코드 | `expression in go must be function call` | 해설의 "함수 호출이 아니다"와 일치 |
| `fix-assert-without-ok` 버그 코드 | `panic: interface conversion: interface {} is int, not string` | 지문·해설과 일치 |
| `fmt.Errorf("너비 %d: 1 이상이어야 해요", 0)`와 `errors.New("너비 0: 1 이상이어야 해요")` | 둘 다 `*errors.errorString`, `reflect.DeepEqual`은 `true` | `implement-validate-rect`의 `call` 기대값과 일치 |
| `errors.Join(ErrNotFound)` | `*errors.joinError`, `Error()`는 원래 메시지, `errors.Is`는 `true` | `implement-classify-error`의 기대값과 일치 |
| `time.After(10ms)` 채널을 한 번 받은 뒤 다시 받기 | 50ms 타임아웃까지 값이 오지 않음(채널이 닫히지 않음) | `03-select` 레슨·`go.mc.after-channel-closed`와 일치 |
| 레슨 `RunnableExample` 18개 | 모두 `gofmt` 형식, 오류 없이 종료, 출력이 walkthrough와 일치. 동시성 예제 9개는 10회 반복 출력이 모두 같음 | 일치 |
| `parsons` 방해 줄(`bad-assert`, `bad-mid`, `wrong-send`, `wrong-inc`, `total = v`) | 지은 대로 체크 실패(panic 또는 출력 불일치) | 해설의 실패 설명과 일치 |

## 1차 검토에서 지적한 항목 (모두 반영됨)

| # | 심각도 | 문제·파일 | 지적 | 반영 확인 |
|---|---|---|---|---|
| 1 | 중간 | `02-errors/lesson.mdx` 38·178행, `02-errors/exercises/007-fix-error-compare.yaml` 50행, `content/misconceptions/go-09-interfaces.yaml` 78~87행(`go.mc.error-is-string`) | `err == "값이 너무 커요"`처럼 `error`와 **문자열 상수**를 비교할 때 Go 1.27.3의 실제 오류는 `cannot convert "값이 너무 커요" (untyped string constant) to type interface{Error() string}`인데 `mismatched types`라고 적음. 문자열 변수와 비교할 때만 `mismatched types error and string`이 남. | 네 곳 모두 문자열 상수 비교는 `cannot convert ... (untyped string constant) to type interface{Error() string}`, 문자열 변수 비교는 `mismatched types error and string`으로 구분해 수정. 레슨 38행·Pitfall 178행·해설 50행·오개념 reality 확인. |
| 2 | 중간 | `03-wrapping/lesson.mdx` 71행 | `errors.As(err, target)`은 컴파일 오류가 아니라 컴파일된 뒤 실행 시 `panic: errors: target must be a non-nil pointer`인데 "컴파일되지 않아요"라고 적음. | 실행할 때 `panic: errors: target must be a non-nil pointer`가 난다고 수정(71행). 직접 실행한 panic과 일치. |
| 3 | 중간 | `01-goroutines/lesson.mdx` 32행 | "`go` 문은 반환값이 있는 함수 호출에도 쓸 수 없어요"는 거짓. `go maker()`(반환 int)는 컴파일·실행되고 반환값이 버려짐. | "`go` 문으로 띄운 함수 호출의 반환값은 받을 수 없어요(버려져요)"로 수정(32행). `go maker()` 컴파일·실행 확인과 일치. |
| 4 | 중간 | `01-goroutines/exercises/009-fix-waitgroup-done.yaml` 8~9·11·76행 | 지문·`bugDescription`·해설이 "끝나지 않고 계속/영원히 기다려요"라고 했지만 실제 Go 1.27.3과 러너는 `fatal error: all goroutines are asleep - deadlock!`(종료 코드 2)로 멈춤. | 지문·`bugDescription`·해설을 `fatal error: all goroutines are asleep - deadlock!`로 수정(9·11·76행). 실제 실행·`go-runner` 기대와 일치. |
| 5 | 높음 | `10-concurrency/lessons/04-concurrency-review/exercises/011-fix-close-too-early.yaml` 58행 | 모범 답안 토큰 편집 거리 8인데 `maxEditDistance: 6`이라 정답이 0.8배 감점됨. | `maxEditDistance`를 10으로 올림(58행). 모범 답안 거리 8을 다시 계산해 8 ≤ 10으로 감점 없음. |
| 6 | 중간 | `03-select/exercises/008-implement-count-even.yaml` 11·55·60행, `03-select/exercises/010-implement-sum-or-timeout.yaml` 11·53·57행, `01-goroutines/exercises/009-fix-waitgroup-done.yaml` 9·62·66행 | `source` 체크가 `range`를 요구하지만 지문과 체크 설명에 없어 일반 `for` 루프 같은 올바른 풀이가 실패함. | 세 문제 모두 지문과 체크 설명에 `range` 요구를 추가(count-even 11·55행, sum-or-timeout 11·53행, fix-waitgroup-done 9·62행). |
| 7 | 중간 | `02-channels/lesson.mdx` 60행 | "`ok`는 채널이 아직 열려 있고 받은 값이 실제로 보낸 값이면 `true`"라고 했지만 바로 아래 예제는 닫힌 뒤 버퍼에 남은 `7`에 `true`를 출력함. | "`ok`는 받은 값이 실제로 보낸 값이면 `true`이고, 채널이 닫혀 버퍼에 남은 값도 없어서 제로 값을 받으면 `false`"로 수정(60행). 예제의 `7 true`·`0 false`와 일치. |
| 8 | 낮음 | `02-channels/exercises/009-fix-multiple-close.yaml` 82행 | "두 번째 close에서 panic"으로 단정했지만 버그 코드는 스케줄링에 따라 `panic: send on closed channel` 또는 `panic: close of closed channel`이 남. | 두 panic 경우를 모두 서술하도록 수정(82행). 15회 실행 관측과 일치. |
| 9 | 낮음 | `10-concurrency/lessons/04-concurrency-review/exercises/008-fill-select-default.yaml` 29~31행 | 힌트 2가 정답 `default`를 그대로 주고 힌트 3이 `select`·`default`를 반복함. | 힌트 1·2를 원리 수준("준비된 채널을 기다리는 구문", "준비된 case가 없을 때 바로 실행되는 case")으로 낮추고 정답 `select`·`default`는 힌트 3에만 남김(29~31행). |

## 수정 후 재검토

작성자가 고친 12개 파일(`2d9efbc`)의 diff와 현재 내용을 모두 다시 읽어 위 9개 항목이 의도대로 반영됐는지 확인했습니다. 수정 과정에서 새로 생긴 사실 오류·문장 문제·체크 충돌은 없었고, `fix_bug` 토큰 거리 다시 계산에서도 `maxEditDistance`를 넘는 문제는 없었습니다(수정한 `fix-close-too-early`는 8 ≤ 10). `pnpm content:check`(오류 0·경고 0), `pnpm content:check:run --frozen`(예제 87/87·출력 예측 52/52·코드 작성 167/167·버그 줄 찾기 17/17·줄 순서 25/25), `pnpm content:report`(단원 35개·승인 문제 391개·기준 위반 0건)도 수정 후 다시 통과했습니다.

## 항목별 판단

| 항목 | 판단 | 내용 |
|---|---|---|
| 문제 문장·보기·해설의 정확성 | 승인 | 1차 지적(컴파일/실행 오류 문구, `go` 문 반환값, 교착 증상, `ok` 조건, close panic 서술)이 모두 실제 동작과 메시지에 맞게 수정됐습니다. 모든 문제가 정답을 하나로 정하고, 실행 결과·해설과 맞습니다. |
| 힌트 단계 | 승인 | 1단계 개념 → 2단계 좁히기 → 3단계 구체적 단서 순서입니다. `fill-select-default`의 2단계 답 노출과 3단계 반복을 원리 수준으로 낮추고 정확한 답을 3단계에만 두었습니다. |
| 개념 정확성·범위 | 승인 | 개념 18개의 요약·`doc` URL·선수 관계·문제 태그가 맞습니다. 통합자가 더한 `go.method.receivers` 선수 링크 2건은 모듈 8 개념이며, 모듈 9~10 선수 관계는 모듈 1~8만 참조합니다. |
| 레슨 MDX | 승인 | 절 순서(레슨 12개 절, 평가 4개 절), `lesson.yaml` 목표 대응, 실행 예제, `Pitfall`과 주 개념 오개념의 대응, 한국어 문체, 원시 HTML 없음이 모두 맞습니다. 1차 지적 본문 서술이 사실에 맞게 수정됐습니다. |
| 오개념 | 승인 | 36개의 `statement`/`reality`와 `remediation.lessonSection`이 사실과 맞고, 문제·보기·방해 줄의 오개념 연결도 타당합니다. `go.mc.error-is-string`도 실제 컴파일 오류 문구로 수정됐습니다. |
| 코드 문제·체크 | 승인 | 실행 검증·`starter`/`buggy` 실패·숨겨진 사례·`symptomCheck`·파슨스 방해 줄 대체가 타당합니다. 지적 5(`maxEditDistance` 10)·지적 6(지문·설명의 `range` 요구)이 반영됐습니다. `maxEditDistance` 13개가 모두 모범 답안 거리 이상이고 source 체크와 지문·설명이 일치합니다. |
| 모듈 10 평가 | 승인 | `concepts.reviewed` 18개(모듈 10 9개 + 모듈 9 9개)를 모든 문항이 하나 이상(가중치 1) 다루고, 풀 21문항·출제 20문항, 유형 9종·난이도 분포, `lesson.yaml`/MDX의 목표·요약이 맞습니다. |

## 승인 항목

이번 범위의 문제 87개(모듈 9 33개, 모듈 10 연습 33개 + 평가 21개), 개념 18개, 오개념 36개, 레슨 MDX 7개를 모두 승인합니다.

| 단원·파일 | 승인 문제 수 |
|---|---|
| `interfaces.interfaces` | 11개(연습 10 + check 1) |
| `interfaces.errors` | 11개(연습 10 + check 1) |
| `interfaces.wrapping` | 11개(연습 10 + check 1) |
| `concurrency.goroutines` | 11개(연습 10 + check 1) |
| `concurrency.channels` | 11개(연습 10 + check 1) |
| `concurrency.select` | 11개(연습 10 + check 1) |
| `concurrency.concurrency-review` | 21개(모듈 10 문항 12 + 나중에 더한 모듈 9 문항 9) |

- 레슨 MDX 7개: `interfaces`·`errors`·`wrapping`·`goroutines`·`channels`·`select`·`concurrency-review` 모두 목표·절 구성·예제·Pitfall·요약이 맞아 승인합니다.
- 개념 18개: 요약·`doc` URL·선수 관계·문제 태그가 모두 맞아 승인합니다.
- 오개념 36개: 정의·치료 위치가 맞고, 문제와의 연결도 승인합니다.
- `fix_bug`의 `maxEditDistance` 13개는 모두 모범 답안 토큰 거리 이상이라 정답 감점이 없습니다.
- 실행 예제 18개: 모두 완전한 프로그램, `gofmt` 형식, 오류 없이 끝나고 출력이 결정적이며(동시성 예제 9개 각각 10회 반복 확인) walkthrough와 실제 실행이 일치합니다.

## 권장 사항과 남은 한계

승인을 막는 남은 문제는 없습니다. 다음은 후속으로 참고할 사항입니다.

- **source 체크 설명과 실제 규칙의 차이(참고).** `channels.fix-multiple-close`의 설명은 "`close`를 한 번만 부르고 `wg.Wait()`로 모든 송신이 끝난 뒤에 닫고 `range`로 받음"이지만 규칙은 `call: close`·`call: wg.Wait`·`range: true` 존재만 봐서 버그 코드도 통과합니다. `concurrency-review.fix-close-too-early`의 "보내기 반복이 끝난 뒤에 채널을 닫음"도 순서를 확인하지 않습니다. `errors.implement-validate-rect`의 설명은 "`fmt.Errorf`로 서식이 있는 오류를 만듦"이지만 규칙은 `import: fmt`만 확인합니다. 출력 체크가 동작을 잡아 주므로 승인에는 문제가 없지만, 나중에 분석기 규칙을 넓힐 때 보강하면 좋습니다.
- **지문에 없는 source 요구(참고).** `interfaces.implement-describe-any`(`switch`), `interfaces.implement-total-area`(`range`), `errors.implement-join-errors`(`range`), `wrapping.implement-status-code`(`errors.As`), `goroutines.implement-sum-all`·`implement-double-all`(`range`)은 체크 설명에는 요구가 보이지만 지문에는 없습니다. 지문에도 한 구절씩 넣으면 지문만 읽고 푸는 학습자가 감점을 피할 수 있습니다.
- **힌트 1의 직접 표현(참고).** `fill-errorf`(힌트 1의 `fmt.Errorf`), `fill-channel-ops`(힌트 1의 `chan`), `fill-any-type-switch`(힌트 1의 `any`)처럼 힌트 1이 정답 토큰을 바로 말하는 경우가 있습니다. 원리 표현으로 낮추고 정확한 토큰은 힌트 3에 두면 "3단계로 좁혀 가기"가 더 일관됩니다.
- **평가 문항 중복(참고).** `concurrency-review.mcq-multi-shared`·`mcq-multi-close-range`는 레슨 `mcq-multi-shared`·`mcq-multi-close-range`와 보기 2~3개가 같고, `mcq-implicit-interface`도 레슨 `mcq-implicit-satisfaction`과 보기 구성이 겹칩니다. 복습 평가라 의도한 수준이면 괜찮지만, 다음에는 보기나 상황을 바꿔 새로 확인하는 편이 좋습니다.
- **`Error()` 결합 형식 서술(참고).** `03-wrapping` 레슨 90행의 "감싼 오류의 `Error()`는 바깥 메시지 뒤에 `: `와 안쪽 메시지를 이어서 보여 줘요"는 예제의 `"바깥쪽: %w"` 형식에는 맞습니다. 일반적으로는 `%w` 위치에 안쪽 메시지가 들어가는 것이라, "`바깥: %w`처럼 쓰면" 같은 한정을 붙이면 더 정확합니다.

## 확인 결과

- 이번 검토에서 고친 콘텐츠 파일: 없음(검토자는 콘텐츠 파일을 수정하지 않았고, 이 검토 기록만 갱신했습니다).
- 자동 검증: 수정 후 `pnpm content:check` 오류 0·경고 0, `pnpm content:check:run --frozen` 예제 87/87·출력 예측 52/52·코드 작성 167/167·버그 줄 찾기 17/17·줄 순서 25/25 통과, `pnpm content:report` 단원 35개·승인 문제 391개·기준 위반 0건.
- 검토자 실행 확인: 위 「실행·컴파일로 확인한 내용」 표의 코드를 `go1.27.3`으로 저장소 밖 임시 폴더에서 컴파일·실행했고, `fix_bug` 토큰 거리는 `packages/exercise-kit/src/types/fix-bug.ts`와 같은 토큰 규칙으로 계산했습니다. 수정 후 `fix-close-too-early`의 `maxEditDistance`가 10으로 올라 모범 답안 거리 8을 포함합니다. 레슨 예제 18개를 추출 실행하고 동시성 예제는 10회 반복해 결정성을 확인했습니다.
- 판정: **승인**. 1차 지적 9건을 모두 확인했고, 이번 범위의 문제 87개·개념 18개·오개념 36개·레슨 MDX 7개를 승인합니다. 남은 문제는 없습니다.
