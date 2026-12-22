# Go 기초 반복문·함수·배열과 슬라이스 AI 교차 검토 기록 (2026-12-23)

예시 과정 `go-basics`의 모듈 4(반복문)·모듈 5(함수)·모듈 6(배열과 슬라이스) 전체 콘텐츠를 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.
기계 검증은 작성자가 이미 통과했다는 결과를 따르고, 이번 검토는 의미 품질(사실 정확성, 정답 하나, 힌트 단계, 개념·오개념 연결, 체크 충분성)에 집중했습니다.
1차 검토에서 15개 항목의 수정이 필요하다고 판정했고, 작성자가 모두 고친 뒤 다시 검토해 **승인**했습니다. 검토자는 콘텐츠 파일을 고치지 않았습니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2026-12-23
- 판정: **승인**
- 관련 문서: [Go 기초 커리큘럼](/docs/design/go-curriculum.md), [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-004](/docs/decisions.md#g-004-소스-구조-검사--확정), [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [이전 검토 기록](/docs/reviews/2026-12-23-values-control-review.md)

## 검토 범위와 방법

| 대상 | 파일·항목 |
|---|---|
| 모듈 4 개념·오개념 | `content/concepts/go-04-loops.yaml`(9개), `content/misconceptions/go-04-loops.yaml`(18개) |
| 모듈 4 레슨 3개·평가 | `for`, `range`, `flow`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 33개(본문 check 3개 포함), `loops-review`의 `lesson.yaml`·`lesson.mdx`, 문항 18개 |
| 모듈 5 개념·오개념 | `content/concepts/go-05-functions.yaml`(9개), `content/misconceptions/go-05-functions.yaml`(18개) |
| 모듈 5 레슨 3개 | `functions`, `results`, `closures`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 33개(본문 check 3개 포함) |
| 모듈 6 개념·오개념 | `content/concepts/go-06-slices.yaml`(9개), `content/misconceptions/go-06-slices.yaml`(17개) |
| 모듈 6 레슨 3개·평가 | `arrays`, `slices`, `slice-ops`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 33개(본문 check 3개 포함), `slices-review`의 `lesson.yaml`·`lesson.mdx`, 문항 21개(작업 트리에 추가된 `013`~`021` 함수 문제 9개 포함) |
| 작업 트리 변경 | `content/.generated/predict-expected.json`(모듈 4~6 기대값 20개), `04-slices-review/lesson.yaml`(제목·요약·`concepts.reviewed`·목표 추가), 새 함수 문제 9개 |

검토 절차:

1. 작성 대화를 보지 않고, `origin/develop` 기준 변경 diff와 위 파일 전부, 모듈 1~3의 기존 레슨·문제(문체와 구조 비교), concept·misconception 파일, [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), G-001~G-007, 이전 검토 기록, `packages/exercise-kit/src/source.ts`(소스 검사 규칙)와 `types/fix-bug.ts`(토큰 편집 거리), `types/parsons.ts`를 읽었습니다.
1. 문제마다 문장·보기·힌트 3단계·해설이 Go 사실과 맞는지, 정답이 하나로 정해지는지, 힌트가 정답을 너무 일찍 드러내지 않는지는 물론, 코드 문제의 체크가 문장이 요구한 기술을 실제로 확인하는지 봤습니다. `fix_bug`는 모범 답안의 토큰 편집 거리도 직접 계산해 `maxEditDistance`와 비교했습니다.
1. 개념 27개의 요약·정의·`doc` URL·선수 관계·`remediation.lessonSection`을 확인하고, 레슨 MDX 11개(평가 포함)의 절 순서, `lesson.yaml` 목표와의 대조, 실행 예제, `Pitfall`과 오개념 정의의 대응, 한국어 문체를 봤습니다. 개념·오개념·Pitfall·ConceptLink·평가 `reviewed` 개념의 참조 무결성은 스크립트로 대조했습니다.
1. 저장소 밖 임시 폴더(`$TMPDIR`)에서 `go1.27.3 darwin/arm64`로 아래 표의 코드를 직접 컴파일·실행해 문장과 실제 동작·오류 메시지를 대조했습니다.
1. `pnpm content:check`, `pnpm content:check:run`, `pnpm content:report`는 작성자가 통과했다는 결과(오류 0, 경고 0, 모든 단원 기준 충족)를 따르고 다시 실행하지 않았습니다. 1차 검토에서 지적한 항목 중 자동 검사가 잡지 못하는 증상 문장·레슨 본문 불일치와 `maxEditDistance` 초과가 포함됩니다.
1. 수정 뒤 작성자가 고친 콘텐츠 파일 22개(새 문제 `016` 포함)를 다시 읽어 15개 항목이 모두 반영됐는지 확인하고, `fix_bug` 토큰 거리·`lesson.yaml`/MDX 목표 개수·남은 옛 문구를 다시 계산·대조했습니다. 수정 후에도 `content/.generated/predict-expected.json`은 작업 트리에 있습니다.

### 실행·컴파일로 확인한 내용

| 확인한 코드 | 결과 (go1.27.3) | 쓰인 곳 |
|---|---|---|
| `01-for` 원리 코드(수정 후: `fmt.Println(i)`가 `if i == 2 { i = 4 }`보다 먼저) | `0 1 2 5` | 지적 1: 레슨 본문 `0, 1, 2, 5`와 일치하게 수정 |
| `01-for` 수정 전 코드(`if`가 출력보다 먼저) | `0 1 4 5` | 1차 지적의 근거 |
| `fix-for-loop-variable`의 버그 코드 | `0 1 4`(`2`와 `3`이 함께 빠짐) | 지적 2: 지문·`bugDescription`·힌트 3을 수정 |
| `for i := 1; i <= 5; i++`에서 `i == 3`일 때 `continue` | `1 2 4 5`(`i++`를 실행한 뒤 조건 검사) | 지적 3: `continue` 설명을 수정 |
| `a = b`(`[2]int`와 `[3]int`) | `cannot use b (variable of type [3]int) as [2]int value in assignment` | 지적 4: 레슨·오개념을 실제 대입 오류에 맞게 수정 |
| `a == b`(`[2]int`와 `[3]int`) | `invalid operation: a == b (mismatched types [2]int and [3]int)` | `mismatched types`가 나오는 문맥은 비교 연산 |
| `fmt.Println(_)` | `cannot use _ as value or type` | 지적 5: 레슨·오개념·문제 해설을 수정 |
| `func greet() void {}` | `undefined: void`(이어서 `missing return`) | `go.mc.void-return-type`과 일치 |
| `greet` 이름만 문장으로 씀 | `greet (value of type func()) is not used` | `go.mc.func-name-without-call`과 일치 |
| `q := divmod(7, 2)` | `assignment mismatch: 1 variable but divmod returns 2 values` | `go.mc.unused-return-auto-dropped`와 일치 |
| `func average(...) (avg float64)` 끝에 `return` 없음 | `missing return` | `fix-average-named-result` 증상과 일치 |

`fix_bug` 모범 답안 토큰 편집 거리(`types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 규칙으로 계산):

| 문제 | 모범 답안 거리 | 수정 후 `maxEditDistance` | 판정 |
|---|---|---|---|
| `go-basics.loops.range.fix-range-copy` | 11 | 12 | 통과(지적 7 반영) |
| `go-basics.slices.slice-ops.fix-two-dim-nil` | 20 | 22 | 통과(지적 8 반영) |
| `go-basics.slices.slice-ops.fix-shared-rows` | 18 | 20 | 통과(지적 9 반영) |
| `go-basics.slices.slices-review.fix-append-capacity` | 27 | 28 | 통과(지적 10 반영) |
| 나머지 `fix_bug` 14개 | 기준 이하 | — | 통과 |

모듈 4~6의 출력 예측 문제 20개(`content/.generated/predict-expected.json`의 기대값)와 레슨 `RunnableExample`의 출력 설명, `find_bug_line` 6개의 버그 줄 번호와 `symptomCheck`는 모두 실제 실행 결과와 일치했습니다. `parsons` 7개의 정답 순서와 방해 줄 `replaces`도 확인했습니다. 수정 후 `fix_bug` 모범 답안 거리가 `maxEditDistance`를 넘는 문제는 없습니다.

## 항목별 판단

| 항목 | 판단 | 내용 |
|---|---|---|
| 문제 문장·보기·해설의 정확성 | 승인 | 1차 지적(증상 문장, `continue` 설명, 배열·`_` 오류 메시지)이 모두 실제 동작과 메시지에 맞게 수정됐습니다. 모든 문제가 정답을 하나로 정하고, 실행 결과·해설과 맞습니다. |
| 힌트 단계 | 승인 | 1단계 개념 → 2단계 좁히기 → 3단계 구체적 단서 순서입니다. `slices-review.fill-slicing`의 2단계 답 노출은 원리 수준으로 내리고 구체적 답을 3단계로 옮겼습니다. 남은 미세 조정은 아래 권장 사항에 적었습니다. |
| 개념 정확성·범위 | 승인 | 개념 27개의 요약·`doc` URL·선수 관계·문제 태그가 맞습니다. `go.flow.break-continue`의 `continue` 설명도 3부분 `for`의 증가식 실행을 포함해 수정됐고, 나머지 개념은 그대로 승인합니다. |
| 레슨 MDX | 승인 | 절 순서(objectives→prerequisites→intro→principle→examples→walkthrough→pitfalls→in-practice→check→practice→summary→next)가 기존과 같고, 모든 레슨의 목표가 `lesson.yaml`과 맞으며, 모든 주 개념과 `Pitfall`을 다룹니다. `for` 예제 출력·`continue` 설명·`slices`의 `append` 문장·`arrays` 오류 메시지·`slices-review` 목표/요약을 모두 수정해 11개 모두 승인합니다. |
| 오개념 | 승인 | 53개의 `statement`/`reality`와 `remediation.lessonSection`이 사실과 맞고, `array-length-not-type`·`blank-identifier-usable`의 메시지, `fix-labeled-continue`의 `bugMisconception`, `slices-review` 보기의 오개념 연결이 수정됐습니다. 일부 연결 보완은 권장 사항에 남깁니다. |
| 코드 문제·체크 | 승인 | 실행 검증·`starter` 실패·숨겨진 사례·`symptomCheck`·파슨스 방해 줄 대체가 타당합니다. `maxEditDistance` 4개가 모범 답안 거리 이상으로 올라 정답 감점이 사라졌고, `source` 체크가 지문에 없는 형식을 요구하던 3개도 지문 명시 또는 규칙 완화로 정리됐습니다. |

## 1차 검토에서 지적한 항목 (모두 반영됨)

| # | 문제·파일 | 지적 | 고치는 방법 제안 |
|---|---|---|---|
| 1 | `go-basics.loops.for` 레슨 (`04-loops/lessons/01-for/lesson.mdx` 65~74행) | 원리 코드 블록은 `if i == 2 { i = 4 }`가 `fmt.Println(i)`보다 먼저라서 `0, 1, 4, 5`를 출력하지만, 바로 아래 설명은 `0, 1, 2, 5`가 출력된다고 했습니다. | 출력을 `if` 앞으로 옮겨 `for-modify` 예제·설명과 맞추거나 설명을 `0, 1, 4, 5`로 고칩니다. |
| 2 | `go-basics.loops.loops-review.fix-for-loop-variable` (`012-fix-for-loop-variable.yaml` 13·15·40행) | 버그 코드는 `0, 1, 4`를 출력(`2`와 `3`이 함께 빠짐)하는데 지문·`bugDescription`은 `0, 1, 3, 4`라고 적었고 힌트 3도 어색했습니다. | 지문·`bugDescription`을 "`2`와 `3`이 빠지고 `0`, `1`, `4`"로, 힌트 3을 "`0`부터 `4`까지 출력"으로 고칩니다. |
| 3 | `go.flow.break-continue` (`content/concepts/go-04-loops.yaml` 61행), `03-flow/lesson.mdx` 35행, `go-basics.loops.flow.mcq-continue-behavior` (`001-mcq-continue-behavior.yaml` 22·36행) | `continue`를 증가식을 건너뛰고 조건 검사로 간다고 설명했지만, 3부분 `for`의 `continue`는 증가식을 실행한 뒤 조건을 검사합니다. | "증가식이 있으면 증가식을 실행한 뒤 다음 조건 검사로 넘어가요"로 고치고 보기 c 해설·해설도 맞춥니다. |
| 4 | `go.mc.array-length-not-type` (`content/misconceptions/go-06-slices.yaml`), `01-arrays/lesson.mdx` 33·143행 | 배열 대입 오류를 `mismatched types`라고 적었지만 실제 Go 1.27.3 대입 오류는 `cannot use b (variable of type [3]int) as [2]int value in assignment`입니다. | 실제 대입 오류 문구(`cannot use ... as [2]int value`)로 바꿉니다. |
| 5 | `go.mc.blank-identifier-usable` (`content/misconceptions/go-05-functions.yaml` 109행), `02-results/lesson.mdx` 181행, `go-basics.functions.results.tf-blank-not-readable` 해설 | Go 1.27.3 메시지는 `cannot use _ as value or type`인데 `cannot use _ as value`까지만 인용했습니다. | 세 곳 모두 `cannot use _ as value or type`으로 맞춥니다. |
| 6 | `go-basics.slices.slices` 레슨 (`06-slices/lessons/02-slices/lesson.mdx` 67행) | "`s = append(s, 값)`처럼 반환값을 받지 않으면"이라고 적어 `=`를 쓴 올바른 형태와 모순됐고, 앞 예제의 `a`·`b`와도 이름이 달랐습니다. | "`append(a, 값)`처럼 반환값을 받지 않으면 `a`의 길이는 그대로"로 고칩니다. |
| 7 | `go-basics.loops.range.fix-range-copy` | 모범 답안 토큰 거리 11 > `maxEditDistance` 10이라 정답도 감점됐습니다. | `maxEditDistance`를 11 이상(예: 12)으로 올립니다. |
| 8 | `go-basics.slices.slice-ops.fix-two-dim-nil` | 모범 답안 토큰 거리 20 > `maxEditDistance` 10. | 20 이상(예: 22)으로 올립니다. |
| 9 | `go-basics.slices.slice-ops.fix-shared-rows` | 모범 답안 토큰 거리 18 > `maxEditDistance` 12. | 18 이상(예: 20)으로 올립니다. |
| 10 | `go-basics.slices.slices-review.fix-append-capacity` | 모범 답안 토큰 거리 27 > `maxEditDistance` 12. | 27 이상(예: 28)으로 올리거나 더 짧은 모범 답안으로 바꿉니다. |
| 11 | `go-basics.slices.slices-review` 레슨 (`04-slices-review/lesson.mdx`) | `lesson.yaml`은 모듈 5 함수 개념 9개를 더해 18개 개념 평가로 바꿨지만 MDX는 목표 3개·"배열과 슬라이스 9가지 개념"·함수 없는 요약 그대로였습니다. | MDX 목표에 네 번째 함수 목표를 추가하고, 평가 소개를 모듈 5·6의 18가지 개념으로, 요약에 함수 개념을 더합니다. |
| 12 | `go-basics.loops.flow.fix-labeled-continue` (`009-fix-labeled-continue.yaml` 55행) | 버그는 레이블 없는 `continue`인데 `bugMisconception: go.mc.label-on-break`를 연결했습니다. | `go.mc.label-unneeded-nested`로 바꾸거나 제거합니다. |
| 13 | `go-basics.slices.slices-review.mcq-multiple-returns` (`016-mcq-multiple-returns.yaml` 17행) | 보기 b `` `n := pair()` ``에 `single-return-only`를 연결했지만 `unused-return-auto-dropped`에 맞는 보기입니다. | 보기 b의 misconception을 `go.mc.unused-return-auto-dropped`로 바꾸고 문제 `misconceptions` 목록을 맞춥니다. |
| 14 | `go-basics.slices.slices-review.fill-slicing` (`007-fill-slicing.yaml` 25~28행) | 힌트 2가 두 빈칸 답(`1`, `4`)을 그대로 주고 힌트 3이 반복했습니다. | 힌트 2를 원리 수준으로 낮추고 구체적 답·`s[1:4]`는 힌트 3에 둡니다. |
| 15 | `source` 체크와 지문 불일치 3개: `functions.implement-grade`, `slices.fix-even-return-nil`, `slices-review.fix-append-capacity` | `implement-grade`는 지문에 없는 `||`를 요구했고, `fix-even-return-nil`은 `shortVarDecl out`·`forbid varDecl out`으로 `var out = []int{}`를 막았으며, `fix-append-capacity`는 지문에 없는 `copy`를 요구해 용량 변경 고침을 막았습니다. | 지문에 요구 형식을 적거나 체크를 완화합니다. |

## 수정 후 재검토

작성자가 고친 22개 파일(`content/concepts/go-04-loops.yaml`, `01-for/lesson.mdx`, `03-flow/lesson.mdx`, `02-results/lesson.mdx`, `01-arrays/lesson.mdx`, `02-slices/lesson.mdx`, `04-slices-review/lesson.mdx`, `04-slices-review/lesson.yaml`, 문제 12개(`016-mcq-multiple-returns.yaml` 포함), 오개념 파일 2개)의 diff를 직접 읽어 아래 15개가 모두 반영됐는지 확인했습니다.

| # | 수정 대상 | 반영 확인 |
|---|---|---|
| 1 | `01-for/lesson.mdx` 원리 코드·문장 순서 | `fmt.Println(i)`를 `if i == 2 { i = 4 }` 앞으로 옮겨 출력이 `0, 1, 2, 5`가 되었고, 본문 "바꾼 값은 이어지는 증가식과 다음 조건 검사에 그대로 이어져요"와 예제·설명이 모두 맞음 |
| 2 | `fix-for-loop-variable` 지문·`bugDescription`·힌트 3 | 지문·`bugDescription`이 "`2`와 `3`이 빠지고 `0`, `1`, `4`"로, 힌트 3이 "`0`부터 `4`까지 출력"으로 바뀌어 실제 동작·해설과 일치 |
| 3 | `continue` 설명 (`go.flow.break-continue`·`03-flow`·`mcq-continue-behavior`) | 개념 요약·레슨·보기 c 해설·해설 모두 "증가식이 있으면 증가식을 실행한 뒤 다음 조건 검사"로 고쳐짐. 설명에 "3부분 `for`에서는 `continue`를 만나도 `i++`가 실행"도 추가 |
| 4 | `array-length-not-type`·`01-arrays` 대입 오류 메시지 | 레슨 2곳은 `cannot use ... as [2]int value`, 오개념은 실제 메시지 `cannot use b (variable of type [3]int) as [2]int value in assignment`로 바뀌어 실제 오류와 일치 |
| 5 | `blank-identifier-usable`·`02-results`·`tf-blank-not-readable` 메시지 | 세 곳 모두 `cannot use _ as value or type`으로 수정 |
| 6 | `02-slices/lesson.mdx` `append` 문장 | "`append(a, 값)`처럼 반환값을 받지 않으면 `a`의 길이는 그대로예요"로 고쳐 앞 예제 변수 이름과 맞음 |
| 7 | `fix-range-copy` `maxEditDistance` | 10 → 12(모범 답안 거리 11 이하, 감점 없음) |
| 8 | `fix-two-dim-nil` `maxEditDistance` | 10 → 22(모범 답안 거리 20 이하, 감점 없음) |
| 9 | `fix-shared-rows` `maxEditDistance` | 12 → 20(모범 답안 거리 18 이하, 감점 없음) |
| 10 | `fix-append-capacity` `maxEditDistance` | 12 → 28(모범 답안 거리 27 이하, 감점 없음) |
| 11 | `04-slices-review/lesson.mdx` | 네 번째 함수 목표 추가, "모듈 5와 6에서 배운 함수와 배열·슬라이스의 18가지 개념", 요약에 함수 인수 복사·여러 반환값·`_`·이름 있는 결과·가변 인자·클로저·`defer` 추가. `lesson.yaml` 목표 4개와 개수·내용 일치 |
| 12 | `fix-labeled-continue` `bugMisconception` | `go.mc.label-on-break` → `go.mc.label-unneeded-nested`로 변경 |
| 13 | `mcq-multiple-returns` 보기 b·목록 | 보기 b misconception이 `go.mc.unused-return-auto-dropped`로 바뀌고 `misconceptions` 목록도 `[unused-return-auto-dropped, multi-return-returns-slice]`로 정리 |
| 14 | `fill-slicing` 힌트 2·3 | 힌트 2가 "`low`는 첫 인덱스, `high`는 마지막으로 담을 인덱스 다음 숫자"라는 원리로 바뀌고, `1`·`4`와 `s[1:4]`는 힌트 3에만 나옴 |
| 15 | `source` 체크·지문 3개 | `implement-grade`는 `binaryOp: '||'`를 제거(`funcDecl Grade`, `+`만 요구, 설명도 수정), `fix-even-return-nil`은 지문에 `:=`와 `[]int{}`·`append`를 명시, `fix-append-capacity`는 지문에 `copy`로 복사한 새 슬라이스에 `append`하는 방식을 명시 |

15개 모두 의도대로 반영됐고, 수정 과정에서 새로 생긴 사실 오류·문장 문제·체크 충돌은 없습니다. 수정 후 토큰 거리 재계산에서도 `maxEditDistance`를 넘는 `fix_bug`는 없었고, `lesson.yaml`과 MDX의 목표 개수·평가 개념 수·대상 목록도 맞습니다.

## 승인 항목

이번 범위의 문제 138개(모듈 4 51개, 모듈 5 33개, 모듈 6 54개), 개념 27개, 오개념 53개, 레슨 MDX 11개를 모두 승인합니다.

| 단원·파일 | 승인 문제 수 |
|---|---|
| `loops.for` | 11개(연습 10 + check 1) |
| `loops.range` | 11개(연습 10 + check 1) |
| `loops.flow` | 11개(연습 10 + check 1) |
| `loops.loops-review` | 18개 |
| `functions.functions` | 11개(연습 10 + check 1) |
| `functions.results` | 11개(연습 10 + check 1) |
| `functions.closures` | 11개(연습 10 + check 1) |
| `slices.arrays` | 11개(연습 10 + check 1) |
| `slices.slices` | 11개(연습 10 + check 1) |
| `slices.slice-ops` | 11개(연습 10 + check 1) |
| `slices.slices-review` | 21개(기존 12 + 나중에 더한 함수 문제 9개) |

- 새 함수 문제 9개(`slices-review` `013`~`021`): 보기·힌트·해설·종류와 개념 배분이 맞고, `016`의 오개념 연결을 고쳐 모두 승인합니다. `lesson.yaml`의 `concepts.reviewed` 18개와 문제 21개의 개념 태그도 일치합니다.
- 레슨 MDX 11개: `for`·`range`·`flow`·`loops-review`·`functions`·`results`·`closures`·`arrays`·`slices`·`slice-ops`·`slices-review` 모두 목표·절 구성·예제·Pitfall·요약이 맞아 승인합니다.
- 개념 27개: 요약·`doc` URL·선수 관계·문제 태그가 모두 맞아 승인합니다(`go.flow.break-continue`의 `continue` 설명 수정 반영).
- 오개념 53개: 정의·치료 위치가 맞고, 수정한 `array-length-not-type`·`blank-identifier-usable`도 실제 Go 메시지와 맞아 승인합니다.
- `fix_bug`의 `maxEditDistance` 4개(12·22·20·28)는 모범 답안 토큰 거리(11·20·18·27) 이상이라 정답 감점이 없습니다.

## 권장 사항과 남은 한계

- **프로그램 전체 문제의 체크 한계(권장·남은 한계).** `functions.fix-call-mutates-copy`(stdout만), `closures.fix-defer-early-return`(stdout만), `arrays.fix-array-copy-arg`(stdout만), `slice-ops.fix-two-dim-nil`(stdout만)은 출력만 하드코딩해도 통과합니다. `arrays.fix-array-double`(source `range`), `slice-ops.fix-shared-rows`(source `range`·`make`)는 이미 버그 코드도 그 규칙을 만족해 사실상 출력만 검사하고, `closures.implement-closure-counter`도 `10+5`처럼 출력을 직접 적는 풀이가 `+` 규칙을 채우며 통과합니다. 현재 분석기 사실(`source.ts`)은 반환값 사용·`defer`·반복문 안 `make` 위치를 구분하지 못해 바로 고칠 수 있는 규칙이 없습니다. 가능하면 `call` 체크가 붙는 `entry` 함수 문제로 바꾸거나, 나중에 분석기 사실을 넓힐 때 보강하기를 권합니다. `implement-sum-not-divisible`은 지문이 `continue`를 요구하지만 현재 소스 규칙으로는 `continue` 사용을 확인하지 못하는 것도 같은 한계입니다.
- **오개념 연결 보완(권장).** `closures.fix-defer-early-return`의 `bugMisconception: go.mc.defer-skipped-on-return`은 "return으로 빠져나가면 등록한 defer도 실행되지 않는다"는 오해인데, 실제 버그는 `defer`를 `if` 뒤에 두어 이른 반환 경로에서 등록조차 되지 않는 것입니다. `closures.fix-closure-state`의 `closure-copies-value`는 `count`를 증가시키지 않는 버그와 결이 다르고, `range.fix-even-index-sum`의 `range-slice-starts-at-one`은 짝수 인덱스 조건을 거꾸로 쓴 버그와 완전히 맞지는 않습니다. 맞는 오개념이 없으면 `[]`로 두거나 새 오개념을 만들 때 연결하는 편이 낫습니다.
- **답안→오개념 매핑(권장).** `loops-review.predict-for-execution-order`는 마지막 줄(`4 10`)이 빠진 답을 `go.mc.for-off-by-one-inclusive`에 연결했는데, 이 오개념은 반대로 `5`가 더 생기는 쪽입니다. `slices-review.predict-defer-order`의 `2\n끝` 답은 FIFO와 인수 나중 평가가 함께 있어야 나오므로 `defer-args-evaluated-at-exit` 하나만으로는 설명되지 않습니다(LIFO로 인수만 나중 평가면 `끝\n2`). `slices-review.mcq-return-type` 보기 b(`func add(a, b int) { return a + b }`)는 `void-return-type`보다 "반환값이 있는데 반환 타입을 생략함"에 가깝고, `predict-closure-counter`의 `1 1\n1`도 `closure-copies-value`와 정확히 대응하지 않습니다. `slices-review.find-copy-reversed`의 `shared` 원인 보기에는 `slice-shares-backing`보다 `slice-assign-shares`가 가깝고, `closures.find-bug-defer-order`의 `args` 원인 보기는 문자열 리터럴이 나중에 바뀐다는 서술이라 `defer-args-evaluated-at-exit`와 어색합니다. `functions.results.parsons-variadic-sum`은 방해 줄에 `variadic-needs-slice` 오개념이 있는데 문제 `misconceptions` 목록에는 빠져 있으니 맞춥니다.
- **힌트 단계 미세 조정(권장).** `loops.for.fill-for-header` 힌트 2가 두 정답(`i <= 4`, `i < 5`)을 그대로 주고 힌트 3은 증가식 안내라, 힌트 2를 "4일 때도 본문을 실행하도록 경계를 정해요"로 줄이고 예시는 힌트 3에 두는 편이 일관됩니다. `results.fill-named-result-variadic`은 힌트 1·2가 `...`와 `nums ...int`를 바로 말하므로 힌트 1을 "마지막 매개변수에 붙이는 표시가 필요해요" 정도로 두고 `...` 표기는 힌트 2~3에 두면 좋습니다. `slices-review.fill-blank-identifier`는 힌트 2와 3이 모두 `_`를 직접 말하므로 힌트 2를 "쓰지 않는 자리의 특별한 식별자"처럼 한 단계 낮춥니다.
- **개념 선수 관계(권장).** `go.for.forms`는 조건 비교를 쓰므로 `go.fmt.comparison-logical`을 선수 개념에 더하는 편이 직접 선수를 적는 규칙에 맞습니다(레슨 `prerequisites`에는 이미 있음). `closures` 레슨 `prerequisites`에는 `go.func.call`이, `arrays` 레슨에는 `go.types.var-declaration`이 빠져 있습니다.
- **순서 표현 정리(권장).** `go.for.loop-variable` 요약과 `go.mc.for-var-modification-ignored`의 `reality`는 아직 "다음 조건 검사와 증가식" 순서로 적혀 있지만 실제 순서는 "증가식 다음 조건 검사"입니다. `01-for/lesson.mdx`(지적 1에서 수정)처럼 "증가식과 다음 조건 검사"로 맞추면 실행 순서 단원과 일관됩니다.
- **`slices-review.fill-slicing` 중복(권장).** `slice-ops.fill-slicing`과 같은 슬라이스·같은 빈칸 답(`1`, `4`)을 씁니다. 평가에서 같은 기술을 다시 확인하는 의도로 볼 수 있어 승인했지만, 다음에 손볼 때는 다른 숫자나 다른 자르기(예: `s[2:]`)로 바꾸면 좋습니다.
- **파슨스 방해 줄과 체크 채점(남은 한계).** `checks`가 있는 파슨스는 동작만 채점하므로, `flow.parsons-labeled-break`처럼 `break outer` 뒤에 방해 줄 `break`를 덧붙여도 도달하지 않는 코드가 되어 컴파일·실행되고 통과합니다. G-006이 "동작하면 어떤 순서든 정답"으로 정한 설계라 그대로 두되, 방해 줄을 정확히 골라야 하는지까지 채점하려면 별도 규칙이 필요합니다.
- **`slices-review` 문제 수와 설명(참고).** 문항 풀이는 21개지만 한 번에 내는 문항(`assessment.itemCount` 미지정)은 엔진 한도로 20개 이내라 분량 규칙에는 걸리지 않습니다. 나머지 1개는 재응시 풀로 남습니다.
- **문장 다듬기(권장).** `functions.functions.implement-sum3` 해설의 "`return a + b + c`를 반환하면 돼요"는 "`a + b + c`를 반환하면 돼요" 또는 "`return a + b + c`를 쓰면 돼요"로 다듬으면 자연스럽습니다. `go.func.call-by-value`의 `doc`은 `#Assignments`보다 `#Calls`가 함수 호출 시 인수 복사를 직접 다루는 절입니다.
- **`array-length-not-type`의 오류 메시지 변수 이름(참고).** 오개념 `reality`가 예시 변수 이름 `b`를 그대로 쓴 `cannot use b ...`를 적었는데, 레슨 본문 2곳은 `cannot use ... as [2]int value`로 표현했습니다. 실제 메시지와 맞고 같은 예제(`a = b`)를 따르는 것이라 승인했지만, 일반 설명에서는 `...` 형태로 맞춰도 좋습니다.

## 확인 결과

- 이번 검토에서 고친 콘텐츠 파일: 없음(검토자는 콘텐츠 파일을 수정하지 않음).
- 자동 검증(작성자 보고): 수정 전·후 모두 `pnpm content:check` 오류 0·경고 0, `pnpm content:check:run` 예제 48/48·출력 예측 32/32·코드 작성 92/92·버그 줄 찾기 10/10·줄 순서 13/13 통과, `pnpm content:report` 모든 단원 기준 충족. 검토자는 다시 실행하지 않았고, 수정 후 diff와 토큰 거리·목표 개수·참조 무결성을 직접 대조했습니다.
- 검토자 실행 확인: 위 「실행·컴파일로 확인한 내용」 표의 코드를 `go1.27.3`으로 저장소 밖 임시 폴더에서 컴파일·실행했고, `fix_bug` 토큰 거리는 `packages/exercise-kit/src/types/fix-bug.ts`와 같은 토큰 규칙으로 계산했습니다. 수정 후에는 네 문제의 `maxEditDistance`가 모두 모범 답안 거리 이상입니다.
- 판정: **승인**. 1차 지적 15개를 모두 확인했고, 이번 범위의 문제 138개·개념 27개·오개념 53개·레슨 MDX 11개를 승인합니다. 위 「권장 사항과 남은 한계」는 승인을 막지 않는 후속 제안입니다.
