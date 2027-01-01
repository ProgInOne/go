# Go 기초 연습 문제 확장(모듈 1~6) AI 교차 검토 기록 (2027-01-01)

예시 과정 `go-basics`의 모듈 1(시작하기)부터 모듈 6(배열과 슬라이스)까지 17개 레슨 단원에 새로 추가한 연습 문제 68개와 `lesson.yaml`의 `practice.targetCount` 변경을 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.
작성 맥락을 보지 않고 `origin/develop..HEAD` diff와 새 문제·변경 파일 전부를 직접 읽고, 저장소 밖 임시 폴더에서 Go 1.27.3으로 코드·메시지를 실행해 확인했습니다.
자동 검사 네 가지를 직접 다시 실행해 오류 0·경고 0을 확인했습니다.
1차 검토에서 `implement_function` 프로그램 문제 3개의 시작 코드(`starter`)가 컴파일되지 않는다고 판정했고, 작성자가 커밋 `c25e423`에서 모두 고친 뒤 다시 읽고 컴파일·실행해 확인해 **승인**했습니다. 검토자는 콘텐츠 파일을 고치지 않았습니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2027-01-01
- 판정: **승인**
- 관련 문서: [Go 기초 커리큘럼](/docs/design/go-curriculum.md), [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-004](/docs/decisions.md#g-004-소스-구조-검사--확정), [G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정), [G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정), [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [2026-12-23 모듈 4~6 검토 기록](/docs/reviews/2026-12-23-loops-functions-slices-review.md)

## 검토 범위와 방법

| 대상 | 파일·항목 |
|---|---|
| 모듈 1~6 레슨 17개 새 문제 | `01-start` 2개(`first-program`, `variables`), `02-values` 3개(`types`, `conversion`, `fmt`), `03-control` 3개(`if`, `switch`, `logic`), `04-loops` 3개(`for`, `range`, `flow`), `05-functions` 3개(`functions`, `results`, `closures`), `06-slices` 3개(`arrays`, `slices`, `slice-ops`)의 새 연습 문제 68개: 개념 확인(선택형) 1개, 코드 이해(`predict_output`·`fill_blank`·`parsons`·`find_bug_line`) 1개, `fix_bug` L2~3 1개, `implement_function` L2~3 1개 (`first-program`은 새 파일 번호가 `009`~`012`, 나머지 16개 레슨은 `011`~`014`) |
| 변경된 레슨 설정 17개 | 각 `lesson.yaml`의 `practice.targetCount` (`first-program` 8→12, 나머지 16개 10→14), 다른 변경 없음 |
| 수정 후 재검토 | 커밋 `c25e423`(모듈 1~6 증량 문제 독립 검토 지적 3건 반영)의 변경 파일 3개: `012-implement-hello-func.yaml`, `014-implement-parsefloat-double.yaml`, `014-implement-pass-check.yaml` |
| 작업 트리 변경 | `content/.generated/predict-expected.json`(작성자·검토자 `content:check:run`이 갱신, 새 출력 예측 10개 포함) |
| 제외 | 평가 단원(`*-review`)은 변경이 없어 검토하지 않음 |

검토 절차:

1. 작성 대화를 보지 않고, `origin/develop..HEAD`의 변경 목록과 diff, 파일 전체 68개, 변경된 `lesson.yaml` 17개를 읽었습니다.
2. [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [Go 기초 커리큘럼](/docs/design/go-curriculum.md), G-001~G-007(`docs/decisions.md`), [2026-12-23 모듈 4~6 검토 기록](/docs/reviews/2026-12-23-loops-functions-slices-review.md), `packages/exercise-kit/src/source.ts`, `types/fix-bug.ts`(토큰 편집 거리), `types/parsons.ts`, `types/find-bug-line.ts`, `types/predict-output.ts`, `types/fill-blank.ts`, `types/mcq.ts`, `types/true-false.ts`, `tools/content-cli/src/quantity.ts`, `packages/go-runner/analyzer/main.go`(소스 사실 종류)를 읽었습니다.
3. 문제마다 문장·보기·힌트 3단계·해설의 사실 정확성, 정답 하나, 힌트 2의 정답 노출 여부, 난이도·개념·오개념 연결·태그·`estimatedSeconds`·검토 메타데이터를 봤습니다. 개념·오개념 파일과 스크립트로 참조 무결성(새 문제가 쓰는 개념이 레슨 `concepts.primary`에 있고 가중치 1인지, 새 문제가 쓰는 오개념 29개가 모두 존재하고 문제 `misconceptions` 목록에 있는지, 주 개념별 연습 문제 수, 힌트 3개, 검토 메타데이터, 유형·난이도 분포)을 대조했습니다.
4. 기존 문제 001~010과 새 문제의 프롬프트·코드(`code`·`template`·`buggy`·`starter`·`solution`·`find_bug_line.code`)를 정규화해 비교해 중복이 없음을 확인했습니다. 기존 레슨 문제·평가 문제와의 문장 중복은 없고, 유형별 일반 프롬프트 문장만 관례대로 겹칩니다.
5. 저장소 밖 임시 폴더(`mktemp -d`)에서 `go1.27.3 darwin/arm64`로 새 문제의 코드·메시지·예측 출력을 직접 컴파일·실행해 대조했습니다. `fix_bug` 17개의 모범 답안 토큰 편집 거리는 `types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 정규식·알고리즘으로 계산해 `maxEditDistance`와 비교했습니다.
6. `pnpm content:check`, `pnpm content:check:run`, `pnpm content:check:run --frozen`, `pnpm content:report`를 작업 트리에서 직접 실행했습니다.
7. 새 `implement_function` 프로그램 문제의 시작 코드는 `go build`로 따로 컴파일해 확인했고, 비교를 위해 기존 `implement_function` 프로그램 문제 전체의 시작 코드도 같은 방법으로 컴파일했습니다. 1차 검토에서 시작 코드 3개가 컴파일되지 않음을 찾았습니다.
8. 수정 뒤 커밋 `c25e423`의 diff와 고친 파일 3개를 다시 읽고, 시작 코드를 `go build`·`gofmt -l`로 확인하고 직접 실행해 예상한 출력과 다른지(체크 실패) 확인한 뒤, `pnpm content:check`, `pnpm content:check:run`, `pnpm content:check:run --frozen`, `pnpm content:report`를 다시 실행했습니다.

### 실행 결과

| 확인 | 결과 |
|---|---|
| `pnpm content:check` | 1차·수정 후 모두 오류 0개, 경고 0개 |
| `pnpm content:check:run` | 1차: 실행 검증(go1.27.3) 예제 87/87, 출력 예측 62/62, 코드 작성 204/204, 버그 줄 찾기 18/18, 줄 순서 28/28 통과, 오류 0개, 경고 0개 (120757ms). 수정 후: 같은 항목 모두 통과, 오류 0개, 경고 0개 (120370ms) |
| `pnpm content:check:run --frozen` | 1차(110167ms)와 수정 후(109549ms) 모두 같은 항목으로 통과, 오류 0개, 경고 0개. `content/.generated/predict-expected.json`이 최신 상태임 |
| `pnpm content:report` | 단원 35개, 승인 문제 459개, 기준 미달 단원 0개, 기준 위반 0건. 17개 레슨 모두 ✓ (`first-program` 승인 12, 나머지 16개 승인 14). 유형 구성비 29/29/14/14/14%(`first-program` 33/33/17/17/0%), 유형 수 8종, 레슨마다 L3 이상 1개 이상 |
| 새 `implement_function` 프로그램 시작 코드 컴파일 | 1차: 3개 실패(지적 1~3), 나머지 14개와 기존 프로그램 시작 코드는 모두 컴파일. 수정 후: 3개 모두 컴파일·gofmt 통과, 기존과 같이 모든 시작 코드가 컴파일되면서 각각 출력·`source` 검사에서 실패 |
| 새 `fill_blank` code 모드 기준 답 채운 코드 | `012-fill-tagless-label`(유일한 code 모드) 채운 코드가 gofmt 형식이고 검사 통과 |
| 새 `fix_bug` 17개 토큰 편집 거리 | 모두 `maxEditDistance` 이하(아래 표) |
| 새 출력 예측 10개 기대값 | `content/.generated/predict-expected.json`의 값과 직접 실행 결과가 모두 일치. 맵 순회·난수·시간 의존 없음 |
| 새 `parsons` 3개·`find_bug_line` 1개 | `content:check:run`의 방해 줄 대체 실패 검증·`symptomCheck`·`fixedCode` 검증 통과. 버그 줄 번호와 고친 줄도 직접 대조 |

### 실행·컴파일로 확인한 내용

| 확인한 코드/메시지 | 결과 (go1.27.3) | 쓰인 곳 |
|---|---|---|
| `score := 15; total := score * 2; fmt.Println(score)` | `declared and not used: total` | `variables.fix-unused-variable` `bugDescription`·해설과 일치 |
| `value := strconv.ParseFloat("2.5", 64)` | `assignment mismatch: 1 variable but strconv.ParseFloat returns 2 values` | `conversion.fix-parsefloat-mismatch` `bugDescription`·해설과 일치 |
| `same := a = b` | `syntax error: unexpected = at end of statement` | `fmt.fix-equality-single-equals` `bugDescription`과 일치 |
| `if name { ... }` (`name` string) | `non-boolean condition in if statement` | `logic.fix-if-string-condition` `bugDescription`·해설과 일치 |
| 3행 2열 2차원 슬라이스에서 `j < len(grid)` | `panic: runtime error: index out of range [2] with length 2` | `slice-ops.fix-two-dim-rows` `bugDescription`·해설과 일치 |
| `for i, v := range nums { sum += v }` | `declared and not used: i` | `range.parsons-range-sum` 해설과 일치 |
| `fmt.Println("합계: ", 4+6)` | `합계:  10`(공백 두 개) | `first-program.fix-println-extra-space` 지문·`bugDescription`과 일치 |
| `float64(21)*9/5 + 32`, `int(f)`, `int(small)` | `69.8`, `69`, `7` | `conversion.predict-temp-convert` 기대값·해설과 일치 |
| `for i := 0; i < 6; i++`에서 `i == 2`일 때 `i = 4` | `0`, `1`, `2`, `5` | `for.predict-loop-var-mutate` 기대값·해설과 일치 |
| `make([]int, 2, 4)`에 `append(base, 3)` | `[1 2 3]`, `[1 2 3]`, `2 3 4` | `slices.predict-append-capacity-share` 기대값·해설과 일치 |
| `"고Go"` `range` | `0 고`, `3 G`, `4 o` | `range.mcq-range-string-offset` 정답과 일치 |
| `fmt.Sprintf("%q %F", "고퍼", 1.5)` | `"고퍼" 1.500000` | `fmt.fill-printf-quote-float`가 `%F`도 받는 것이 타당(%F는 %f의 별칭) |
| 나머지 새 출력 예측(`values.types`, `control.if`, `control.logic`, `for`, `flow`, `closures`, `arrays`, `slice-ops`) | 기대값과 일치 | 모두 결정적 |
| 수정 후 `implement-hello-func` 시작 코드 | `go build` 성공, gofmt 통과, 실행 출력 없음(기대 `안녕, Go`·`끝`과 달라 출력 검사 실패, `call: greet` 없음) | 지적 1 반영 확인 |
| 수정 후 `implement-parsefloat-double` 시작 코드 | `go build` 성공, gofmt 통과, 실행 출력 `2.5`(기대 `5 <nil>`과 달라 출력 검사 실패, `call: strconv.ParseFloat` 없음) | 지적 2 반영 확인 |
| 수정 후 `implement-pass-check` 시작 코드 | `go build` 성공, gofmt 통과, 실행 출력 `통과: false` 두 줄(기대 `통과: true`, `통과: false`와 달라 출력 검사 실패, `<` 연산 없음) | 지적 3 반영 확인 |

`fix_bug` 모범 답안 토큰 편집 거리(`types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 규칙):

| 문제 | 모범 답안 거리 | `maxEditDistance` | 판정 |
|---|---|---|---|
| `start.first-program.fix-println-extra-space` | 1 | 4 | 통과 |
| `start.variables.fix-unused-variable` | 2 | 4 | 통과 |
| `values.types.fix-zero-value-print` | 2 | 4 | 통과 |
| `values.conversion.fix-parsefloat-mismatch` | 3 | 6 | 통과 |
| `values.fmt.fix-equality-single-equals` | 1 | 3 | 통과 |
| `control.if.fix-missing-return` | 1 | 3 | 통과 |
| `control.switch.fix-switch-default` | 8 | 12 | 통과 |
| `control.logic.fix-if-string-condition` | 2 | 4 | 통과 |
| `loops.for.fix-even-print` | 1 | 3 | 통과 |
| `loops.range.fix-rune-count` | 7 | 14 | 통과 |
| `loops.flow.fix-labeled-break` | 3 | 6 | 통과 |
| `functions.functions.fix-arg-order` | 2 | 4 | 통과 |
| `functions.results.fix-max-named-result` | 10 | 16 | 통과 |
| `functions.closures.fix-defer-arg` | 7 | 16 | 통과 |
| `slices.arrays.fix-array-index` | 2 | 4 | 통과 |
| `slices.slices.fix-empty-nil` | 4 | 8 | 통과 |
| `slices.slice-ops.fix-two-dim-rows` | 3 | 6 | 통과 |

### 분포·참조 확인

| 확인 | 결과 |
|---|---|
| 레슨별 연습 문제 수와 `targetCount` | 17개 모두 일치(`first-program` 12, 나머지 14). `usage: check` 문제는 제외하고 셈 |
| 유형 구성비(개념/코드/디버깅/구현/응용) | 16개 레슨 29/29/14/14/14%, `first-program` 33/33/17/17/0%로 모두 30/30/15/15/10%의 ±10%p 안. `content:report`도 위반 0건 |
| 유형 다양성 | 17개 레슨 모두 8종, 한 유형 최대 36% |
| 주 개념별 문제 수 | 모든 주 개념 3개 이상(최소 4개, `first-program` 6·8개, 나머지 레슨 4~7개). 새 4문제는 레슨 주 개념 2~3개에 2개씩 고르게 배분되거나(개념이 1개인 `variables`는 4개 모두 같은 개념) 기존 개념 문제와 합쳐 균형을 이룸 |
| 난이도 | 새 문제 68개는 L2 51개, L3 17개. 17개 레슨 모두 L3 이상 문제 1개 이상(기존 L4 응용 문제 포함). `first-program`·`variables`는 L2 비중이 높지만 입문 레슨의 기존 구성과 같고 도구 기준을 충족 |
| 개념·오개념·검토 메타데이터 | 새 문제가 쓰는 개념 33개는 모두 존재하고 레슨 주 개념이며 `weight: 1`. 새 문제가 쓰는 오개념 29개는 모두 존재하고 각 문제 `misconceptions` 목록에 있음. 68개 모두 `status: approved`, `draftedBy: ai:claude`, `reviewedBy: ai:reviewer`, 힌트 3개, 태그·`estimatedSeconds` 있음 |
| 중복 | 새 문제끼리, 기존 연습 문제와 프롬프트·코드·템플릿·버그 코드·모범 답안·시작 코드가 겹치지 않음 |
| `lesson.yaml` 변경 | 17개 모두 `practice.targetCount` 한 줄만 변경 |

## 항목별 판단

| 항목 | 판단 | 내용 |
|---|---|---|
| 문제 문장·보기·해설의 정확성 | 승인 | 새 68개의 정답이 하나로 정해지고, 보기·해설·증상 문장이 실제 Go 동작과 오류 메시지에 맞습니다. `fix_bug`의 `bugDescription` 5개 메시지와 `find_bug_line` 증상도 직접 실행 결과와 일치합니다. |
| 힌트 단계 | 승인 | 68개 모두 1단계 개념 → 2단계 좁히기 → 3단계 구체적 단서 순서이고, 2단계가 빈칸·코드·출력 답을 그대로 적은 문제는 없습니다. `fill_printf_quote_float`·`fill-tagless-label` 등은 3단계에서만 답을 말합니다. |
| 개념 정확성·오개념 | 승인 | 개념 참조·가중치·레슨 주 개념 포함 여부와 오개념 29개의 정의·사용이 모두 타당합니다. `fix-defer-arg`의 `defer-args-evaluated-at-exit` 연결은 관련 개념으로 볼 수 있어 승인하되 아래 권장 사항에 적었습니다. |
| 분포·기준 | 승인 | `targetCount` 17개가 실제 연습 문제 수와 일치하고, 구성비·유형 다양성·주 개념 최소 수·L3 확보를 모두 만족합니다. |
| 코드 문제·체크 | 승인 | `buggy`·시작 코드 실패, 모범 답안 통과, gofmt, `source` 체크와 지문 일치, `maxEditDistance` 여유, `parsons` 방해 줄·`find_bug_line`·`fill_blank` code 모드 검증은 모두 통과했습니다. 1차 검토에서 찾은 `implement_function` 프로그램 시작 코드 3개의 컴파일 오류가 `c25e423`에서 고쳐졌고, 17개 시작 코드 모두 컴파일되면서 체크에는 실패합니다. |
| 레슨 설정 | 승인 | `lesson.yaml`의 `targetCount` 변경 17개만 있으며 값이 모두 맞습니다. |

## 1차 검토에서 지적한 항목 (모두 반영됨)

| # | 심각도 | 문제·파일 | 지적 | 고치는 방법 |
|---|---|---|---|---|
| 1 | 보통 | `go-basics.start.first-program.implement-hello-func` (`content/courses/go-basics/modules/01-start/lessons/01-first-program/exercises/012-implement-hello-func.yaml`, `starter`의 `import "fmt"`) | 시작 코드가 `fmt`를 가져오지만 쓰지 않아서 `go build`가 `"fmt" imported and not used` 컴파일 오류로 실패합니다. 기존 `implement_function` 프로그램 문제의 시작 코드는 모두 컴파일되는데 이 문제만 학습자가 아무것도 고치기 전에 과제와 무관한 unused import 오류를 보게 됩니다. | `starter`에서 `import "fmt"`를 지워 컴파일되게 하거나(모범 답안에는 그대로 둠), `fmt`를 쓰는 최소 코드를 시작 코드에 넣으세요. 시작 코드는 컴파일되되 출력·`source` 검사 중 하나 이상은 실패해야 합니다. 고친 뒤 `pnpm content:check:run`을 다시 실행하세요. |
| 2 | 보통 | `go-basics.values.conversion.implement-parsefloat-double` (`content/courses/go-basics/modules/02-values/lessons/02-conversion/exercises/014-implement-parsefloat-double.yaml`, `starter`의 `"strconv"`) | 시작 코드가 `strconv`를 가져오지만 쓰지 않아서 `go build`가 `"strconv" imported and not used` 컴파일 오류로 실패합니다. 이 문제의 핵심인 `strconv.ParseFloat`를 쓰기 전에 학습자가 과제와 무관한 import 오류를 보게 됩니다. | `starter`의 import를 `"fmt"`만 남기거나(`text`와 `fmt.Println(text)`만 사용), `strconv`를 쓰는 시작 코드로 바꿔 컴파일되게 하세요. 시작 코드가 출력·`source` 검사에서 실패하는 것은 유지하고 `pnpm content:check:run`으로 다시 확인하세요. |
| 3 | 보통 | `go-basics.values.fmt.implement-pass-check` (`content/courses/go-basics/modules/02-values/lessons/03-fmt/exercises/014-implement-pass-check.yaml`, `starter`의 `absent1`·`absent2`) | 시작 코드가 `absent1`, `absent2`를 선언하고 쓰지 않아서 `go build`가 `declared and not used: absent1`, `declared and not used: absent2` 컴파일 오류로 실패합니다. 시작 화면에서 "실행"을 누르면 `&&`·`<` 조건 조합 과제와 무관한 unused variable 오류가 먼저 보입니다. | 시작 코드가 컴파일되도록 `absent1`·`absent2`를 출력 식에 쓰거나(예: 의도적으로 틀린 비교식에 사용) `_ = absent1`·`_ = absent2`로 사용 처리하세요. 시작 코드가 올바른 해답이 되지 않게 출력·`source` 검사에서 실패하는 상태를 유지하고 `pnpm content:check:run`으로 다시 확인하세요. |

### 수정 후 재검토 (`c25e423`)

작성자가 고친 파일 3개의 diff와 파일 전체를 다시 읽고, 시작 코드를 Go 1.27.3으로 컴파일·실행했으며 자동 검사를 다시 통과시켜 아래 3개가 모두 반영됐는지 확인했습니다.

| # | 수정 대상 | 반영 확인 |
|---|---|---|
| 1 | `012-implement-hello-func.yaml` `starter` | `import "fmt"`를 지워 시작 코드가 `package main`·빈 `greet`·빈 `main`만 남았습니다. `go build` 성공, gofmt 통과, 실행 출력이 없어 기대 출력(`안녕, Go`, `끝`) 검사와 `call: greet` 검사에서 실패합니다. 모범 답안과 힌트·해설·검사는 그대로입니다. |
| 2 | `014-implement-parsefloat-double.yaml` `starter` | import가 `import "fmt"` 하나로 줄었습니다. `go build` 성공, gofmt 통과, 실행 출력 `2.5`가 기대 `5 <nil>`과 달라 출력 검사와 `call: strconv.ParseFloat` 검사에서 실패합니다. 모범 답안과 힌트·해설·검사는 그대로입니다. |
| 3 | `014-implement-pass-check.yaml` `starter` | 두 출력 식이 `score1 >= 60 && absent1 > 3`, `score2 >= 60 && absent2 > 3`으로 바뀌어 `absent1`·`absent2`가 쓰이고 `go build`·gofmt를 통과합니다. 실행 출력은 `통과: false` 두 줄이라 기대 `통과: true`, `통과: false`와 달라 출력 검사에서 실패하고, `<` 연산이 없어 `ops` 검사에서도 실패합니다. 지문에 명시된 `>=`, `<`, `&&` 요구와 모범 답안·힌트·해설은 그대로입니다. |

3개 모두 시작 코드가 컴파일되면서 체크에는 실패하는 상태가 됐고, 수정 뒤 `pnpm content:check`(오류 0·경고 0), `pnpm content:check:run`(예제 87/87, 출력 예측 62/62, 코드 작성 204/204, 버그 줄 찾기 18/18, 줄 순서 28/28, 오류 0·경고 0), `pnpm content:check:run --frozen`, `pnpm content:report`(35개 단원, 승인 459개, 기준 위반 0건)가 모두 통과했습니다. 수정 과정에서 새로 생긴 사실 오류·문장 불일치·검사 충돌은 없습니다. 남은 문제는 없습니다.

## 통과 확인한 내용

- **새 문제 68개 문장·정답·해설**: 모든 문제가 정답을 하나로 정하고, 보기·해설·힌트 3단계가 실제 Go 동작과 맞습니다. 선택형 17개(개념 확인: `mcq_single` 7, `mcq_multi` 4, `true_false` 6)의 정답·오답 해설·오개념 연결이 정확합니다. `mcq_multi` 4개의 정답 집합(`start.first-program.multi-program-structure` a·b·c, `values.conversion.multi-type-conversion` a·b·e, `functions.results.mcq-multi-named-variadic` a·b·d, `slices.slices.mcq-multi-nil-empty` a·b·c)이 모두 타당합니다.
- **코드 이해 17개**: `predict_output` 10개의 기대값이 `content/.generated/predict-expected.json`과 직접 실행 결과에 일치하고 맵·난수·시간 의존이 없습니다. `fill_blank` 3개(`fill-println-fmt`, `fill-printf-quote-float`는 text 모드, `fill-tagless-label`은 code 모드)의 빈칸 답·자리표시·gofmt가 맞습니다. `parsons` 3개(`variables.parsons-swap-values`, `range.parsons-range-sum`, `results.parsons-blank-discard`)는 체크가 결정적이고 `replaces` 방해 줄 대체가 모두 실패합니다. `find_bug_line` 1개(`functions.find-bug-ignored-return`)는 `bugLines: [11]`이 `double(score)` 반환값 무시 줄을 정확히 가리키고, `symptomCheck`(`5`), `fixedCode`(11행만 `score = double(score)`로 수정), `causeOptions`의 정답 하나·오개념이 모두 맞습니다.
- **`fix_bug` 17개**: `buggy`가 적어도 하나의 검사를 통과하지 못하고 모범 답안이 모든 검사를 통과하며, 모범 답안이 gofmt입니다. `maxEditDistance` 17개 모두 모범 답안 토큰 거리보다 큽니다(위 표). 컴파일 오류를 묻는 문제 4개(`fix-unused-variable`, `fix-parsefloat-mismatch`, `fix-equality-single-equals`, `fix-if-string-condition`)의 `bugDescription` 메시지가 실제 Go 1.27.3 메시지와 정확히 일치합니다. 런타임 문제(`fix-two-dim-rows`)의 panic 메시지도 일치합니다.
- **`implement_function` 17개**: `entry` 10개는 시작 코드가 컴파일되고 적어도 하나의 `call`·`source` 검사에서 실패하며 모범 답안이 모든 검사를 통과합니다. `entry`가 없는 프로그램 문제 7개도 수정된 3개를 포함해 시작 코드 7개 모두 컴파일·gofmt를 통과하고 적어도 하나의 검사에서 실패하며, 모범 답안이 모든 검사를 통과합니다. 모든 시작 코드·모범 답안이 gofmt 형식입니다. `source` 검사는 모두 지문에 적힌 구성(함수 선언·호출, `:=`/`=`, `var`, `range`, `if`, `switch`, `for`, `binaryOp`, `make`/`copy`, `append`, `strconv.ParseFloat`, 인덱스 대입, `shortVarDecl`)만 요구하고 지문에 없는 형식을 숨기지 않습니다.
- **개념·오개념**: 새 문제가 참조하는 개념 33개(모두 해당 레슨 주 개념)와 오개념 29개가 모두 존재하고, 각 문제의 `concepts`는 `{id, weight: 1}`로 레슨 `concepts.primary`에 속합니다. 오개념은 모두 그 문제의 오답·방해 줄·원인 보기와 정확히 대응합니다(예: `range.parsons-range-sum`의 `range-must-use-both`/`range-value-is-index`, `slices.mcq-multi-nil-empty`의 `nil-slice-not-appendable`/`empty-literal-is-nil`, `functions.find-bug-ignored-return`의 `func-arg-shares-variable`).
- **분포·설정**: 위 「분포·참조 확인」 표대로 17개 레슨의 `targetCount`와 실제 문제 수가 일치하고, 구성비·유형 다양성·주 개념 최소 수·L3 확보를 모두 만족합니다. `lesson.yaml` 17개는 `targetCount`만 바뀌었습니다.
- **자동 검증**: 1차와 수정 후 모두 `content:check`, `content:check:run`, `content:check:run --frozen`, `content:report`가 오류 0·경고 0이고 모든 단원이 기준 충족이며 승인 문제 총합 459개입니다.

## 권장 사항과 남은 한계

- **프로그램 문제의 체크 한계(권장·남은 한계).** `conversion.fix-parsefloat-mismatch`와 `conversion.implement-parsefloat-double`은 `value, _ := strconv.ParseFloat(...)`에 `fmt.Println(value*2, nil)`을 쓰는 풀이가 출력(`5 <nil>`)과 `source` 검사(`strconv.ParseFloat` 호출)를 모두 통과해, 지문이 요구한 "오류 값을 변수에 받아 함께 출력"을 확인하지 못합니다. `first-program.fix-println-extra-space`는 stdout만 검사해 출력을 직접 적는 풀이가 통과하고, `first-program.implement-hello-func`는 `greet` 본문이 아니라 `greet` 선언·호출만 확인합니다. 현재 소스 사실(`source.ts`)로는 반환값 사용·`defer`·오류 변수 사용을 구분하지 못해 바로 고칠 규칙이 없으므로 승인을 막지 않는 한계로 남깁니다.
- **`source` 설명과 실제 검사 범위(권장).** `results.implement-blank-pair`의 설명은 "`n, _ := pair()`로 `n`을 선언하고 두 번째 값은 버림"이지만 검사는 `shortVarDecl: n`만 봅니다. `types.implement-var-types` 설명의 "(타입 생략)"도 검사하지 않습니다. 지문에 없는 형식을 요구하지는 않으므로 문제는 없지만, 검사로 확인하지 못하는 부분은 설명에서 기대하는 만큼 채점되지 않는다는 점을 알고 두는 편이 좋습니다.
- **`defer` 체크(권장).** `closures.implement-defer-work`는 지문이 `defer`를 요구하지만 `source.ts`에 `defer` 규칙이 없어 stdout만 검사하므로, `if` 안팎에 `정리` 출력을 직접 넣어도 통과합니다. 분석기 사실을 늘릴 때 `defer` 사용 확인을 더하기를 권합니다.
- **오개념 연결 보완(권장).** `closures.fix-defer-arg`의 버그는 `defer`에 넘긴 인수의 평가 시점이 아니라 `defer`로 미룬 익명 함수가 실행 시점의 `label`을 읽는 것입니다. `defer-args-evaluated-at-exit`은 같은 레슨 `tf-defer-arg-eval`에서 직접 다루는 관련 오개념이라 승인했지만, 정확히 맞는 오개념이 없다면 따로 두는 편이 더 정확합니다. `slices.fix-empty-nil`의 `empty-literal-is-nil`도 "`[]int{}`는 nil이다"라는 반대 방향 오해라서 버그(`var empty []int`)와 완전히 대응하지는 않습니다.
- **문장 다듬기(권장).** `start.first-program.multi-program-structure` 해설이 보기에 없는 `greet` 함수를 예로 들어 설명합니다(레슨 예제의 이름이면 그대로 두어도 됨). `loops.flow.fix-labeled-break` 지문은 버그 출력이 `1 3`, `2 2`, `3 1` 세 줄인데 "`끝: 변경`이 출력돼요"처럼 첫 줄을 빼고 증상만 적은 곳이 있어(`closures.fix-defer-arg` 지문) `bugDescription`과 함께 읽으면 분명하지만 지문만으로는 조금 아쉽습니다.
- **난이도 분포(참고).** `first-program`(L2 67%)과 `variables`(L2 79%)는 L3가 1개뿐이고 L4가 없습니다. 입문 레슨이라 자연스럽고 도구 기준도 충족하지만, 이후 연습 세트의 난이도 분포를 넓힐 때 첫 모듈에 L3·L4를 조금 더 두는 것을 고려할 수 있습니다.

## 확인 결과

- 이번 검토에서 고친 콘텐츠 파일: 없음(검토자는 콘텐츠 파일을 수정하지 않음).
- 검토자 실행: 위 「실행 결과」「실행·컴파일로 확인한 내용」「`fix_bug` 모범 답안 토큰 편집 거리」「분포·참조 확인」 표의 모든 항목을 Go 1.27.3과 저장소 도구로 직접 확인했습니다.
- 수정 후 재검토: 커밋 `c25e423`의 변경 파일 3개를 다시 읽고 시작 코드 3개를 `go build`·`gofmt -l`·직접 실행으로 확인했으며, `content:check`·`content:check:run`·`content:check:run --frozen`·`content:report`를 다시 실행해 모두 통과했습니다. 지적 3건이 모두 반영됐고 남은 문제는 없습니다.
- 판정: **승인**. 이번 범위의 새 문제 68개와 `targetCount` 변경 17개를 승인합니다. 위 「권장 사항과 남은 한계」는 승인을 막지 않는 후속 제안입니다.
