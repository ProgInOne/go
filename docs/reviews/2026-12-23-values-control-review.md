# Go 기초 값과 연산·조건과 분기 AI 교차 검토 기록 (2026-12-23)

예시 과정 `go-basics`의 모듈 1에 더한 문제 2개와 모듈 2(값과 연산)·모듈 3(조건과 분기) 전체 콘텐츠를 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.
기계 검증은 작성자가 이미 통과했다는 결과를 따르고, 이번 검토는 의미 품질(사실 정확성, 정답 하나, 힌트 단계, 개념·오개념 연결, 체크 충분성)에 집중했습니다.
1차 검토에서 12개 항목의 수정이 필요하다고 판정했고, 작성자가 모두 고친 뒤 다시 검토해 **승인**했습니다. 검토자는 콘텐츠 파일을 고치지 않았습니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2026-12-23
- 관련 문서: [Go 기초 커리큘럼](/docs/design/go-curriculum.md), [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [이전 검토 기록](/docs/reviews/2026-11-30-go-basics-variables-misconceptions-review.md)

## 검토 범위와 방법

| 대상 | 파일·항목 |
|---|---|
| 모듈 1 추가 문제 2개 | `01-first-program/exercises/008-predict-println-values.yaml`, `02-variables/exercises/010-mcq-assign-twice.yaml`, 두 레슨 `lesson.yaml`의 `practice.targetCount` |
| 모듈 2 개념·오개념 | `content/concepts/go-02-values.yaml`, `content/misconceptions/go-02-values.yaml` |
| 모듈 2 레슨 4개 | `types`, `conversion`, `fmt`, `values-review`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 42개(본문 check 3개 포함) |
| 모듈 3 개념·오개념 | `content/concepts/go-03-control.yaml`, `content/misconceptions/go-03-control.yaml` |
| 모듈 3 레슨 3개 | `if`, `switch`, `logic`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 33개(본문 check 3개 포함) |
| 문서 변경 | `content/courses/go-basics/course.yaml`, 두 `module.yaml`, `docs/design/go-curriculum.md`, `docs/guides/content-authoring.md` |

검토 절차:

1. 작성 대화를 보지 않고, 변경 diff와 위 파일 전부, 모듈 1의 기존 레슨·문제(문체와 구조 비교), `content/concepts/go.yaml`, `content/misconceptions/go.yaml`, [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), G-001~G-007, 이전 검토 기록, `packages/exercise-kit/src/source.ts`(소스 검사 규칙)를 읽었습니다.
1. 문제마다 문장·보기·힌트 3단계·해설이 Go 사실과 맞는지, 정답이 하나로 정해지는지, 힌트가 정답을 너무 일찍 드러내지 않는지는 물론 코드 문제의 체크가 문장이 요구한 기술을 실제로 확인하는지 봤습니다.
1. 개념 18개(모듈 2·3)와 오개념 32개의 요약·정의·`doc` URL·선수 관계·`remediation.lessonSection`을 확인하고, 레슨 MDX의 절 순서, 목표, 실행 예제, `Pitfall`과 오개념 정의의 대응, 한국어 문체를 봤습니다.
1. 저장소 밖 임시 폴더(`$TMPDIR`)에서 `go1.27.3 darwin/arm64`로 아래 표의 코드를 직접 컴파일·실행해 문장과 실제 동작을 대조했습니다.
1. `pnpm content:check`, `pnpm content:check:run`, `pnpm content:report`는 작성자가 통과했다는 결과(오류 0, 경고 0, 모든 단원 기준 충족)를 따랐고 다시 실행하지 않았습니다. 수정 후 작성자 확인은 `content:check` 오류 0·경고 0, `content:check:run` 예제 21/21·출력 예측 12/12·코드 작성 38/38·버그 줄 찾기 4/4·줄 순서 5/5 통과입니다. `content/.generated/predict-expected.json`의 새 기대값 10개(모듈 1 `predict-println-values`, 모듈 2·3의 `predict_output` 9개)는 작성자가 갱신해 작업 트리에 두었고, 검토자는 손대지 않았습니다.

### 실행·컴파일로 확인한 내용

| 확인한 코드 | 결과 (go1.27.3) | 쓰인 곳 |
|---|---|---|
| `const rate = 0.1` 다음 `rate = 0.2` | `cannot assign to rate (neither addressable nor a map index expression)` | 1차 지적 2: 초안의 `(declared const)` 문구를 작성자가 `cannot assign to rate`로 고치고 이 메시지를 병기함 |
| `const maxItems = 5` 다음 `maxItems = 8` | `cannot assign to maxItems (neither addressable nor a map index expression)` | `conversion.fix-const-reassign`의 `bugDescription`을 `cannot assign to maxItems`에 맞게 수정함 |
| `const max int = 10; var ratio float64 = max` | `cannot use max (constant 10 of type int) as float64 value in variable declaration` | `conversion`의 타입 있는 상수 설명 |
| `count := 3; if count {` | `non-boolean condition in if statement` | 1차 지적 10: `fmt` 레슨 Pitfall과 `go.mc.number-as-condition` reality에 `non-boolean condition`, 논리 연산의 `mismatched types`와 구분해 반영 |
| `name := "고퍼"; if name {` | `non-boolean condition in if statement` | `logic` 레슨의 `non-bool-condition` 예제와 오개념 |
| `if n := 4; n > 0 { }; _ = n` | `undefined: n` | `if` 초기화 문 범위 설명 |
| `x := 1; x := 2` | `no new variables on left side of :=` | 모듈 1 `:=` 오개념 |
| `fmt.Println("%d", 42)` | `%d 42` | `fmt.Println`이 서식 동사를 해석하지 않음 |
| `fmt.Printf("%s\n", true)` | `%!s(bool=true)` | `fmt.multi-fmt-verbs` 보기 d |
| `fmt.Println(false, "", 0)` | `false  0` | `values-review.predict-zero-values` 정답 |
| `string(65)` | `A` | `string(65)` 오개념과 `fix-string-of-int` |
| `true + 1` | `invalid operation: true + 1 (mismatched types untyped bool and untyped int)` | `bool` 산술 오개념 |
| `count + price`(`int`+`float64`) | `invalid operation: count + price (mismatched types int and float64)` | `implicit-conversion` 오개념 |
| `var product string = 1000` 등 네 줄 | `cannot use 1000 (untyped int constant) as string value in variable declaration` 등 | `fix-mismatched-types`의 오류 설명 |

## 항목별 판단

| 항목 | 판단 | 내용 |
|---|---|---|
| 문제 문장·보기·해설의 정확성 | 승인 | 모든 문제가 정답을 하나로 정하고, 보기·해설의 Go 사실과 출력은 직접 실행과 맞습니다. 1차 검토에서 지적한 `predict-println-values` 힌트 2, `mcq-int-division` 힌트 3, 상수 대입 오류 문구(수정 대상 1·2·3)는 모두 사실에 맞게 고쳤습니다. |
| 힌트 단계 | 승인 | 1단계 개념 → 2단계 좁히기 → 3단계 구체적 단서 순서입니다. `fill-type-conversion`·`fill-type-names`는 정답을 힌트 3으로 옮기고 2번째 힌트를 원리 수준으로 바꿨고, `values-review.mcq-strconv-atoi`는 힌트 1에서 함수 이름을 빼고 2번째 힌트에서 `Atoi`·`Itoa`를 비교하며, `multi-var-declarations` 힌트 1은 실제 보기를 가리키도록 고쳤습니다(수정 대상 4~7). |
| 개념 정확성·범위 | 승인(권장 보완) | 개념 18개의 요약은 정확하고 `doc` URL은 모두 `go.dev`·`pkg.go.dev` 공식 문서입니다. 각 레슨의 주 개념 3개와 연습 문제의 개념 태그·가중치가 맞습니다. `if.branches`·`logic.operators` 등이 직접 의존하는 `go.fmt.comparison-logical`을 선수 개념에 적지 않은 점과, 모듈 2 `comparison-logical`과 모듈 3 `operators`·`comparison`의 내용 겹침은 권장 보완으로 적습니다. |
| 레슨 MDX | 승인 | 절 순서(objectives→prerequisites→intro→principle→examples→walkthrough→pitfalls→in-practice→check→practice→summary→next)가 기존과 같고, 목표·요약이 개념과 맞으며, 모든 주 개념을 다룹니다. 예제 3개 이하, `expectError` 2개(타입 불일치, 비-bool 조건)가 실제 오류를 냅니다. `Pitfall`은 개념의 모든 오개념과 대응합니다. 1차 검토에서 지적한 `logic` 예제의 출력 문구와 `fmt` `Pitfall`의 오류 종류 설명(수정 대상 10·11)도 반영됐습니다. |
| 오개념 | 승인 | 32개 모두 `statement`/`reality`가 사실과 맞고, `remediation.lessonSection`이 해당 레슨 `#pitfalls`를 가리키며, Pitfall 블록과 정의가 대응합니다. `const-reassign`의 오류 문구와 `number-as-condition`의 조건 오류 설명을 고쳤고, 문제의 오개념 연결도 `fix-boundary-check`·`fix-ticket-order`에서 `[]`로 정리했습니다(수정 대상 2·9·10·12). |
| 코드 문제 | 승인 | `predict_output` 10개 출력은 실행 결과와 같고 `misconceptionByAnswer` 키도 맞습니다. `implement_function`·`fix_bug`는 보이는 사례와 숨겨진 사례(경계값·음수·0 등)가 충분하고 `starter`가 실패합니다. `fill_blank`·`parsons`·`find_bug_line`은 정답이 하나로 정해지며 방해 줄·버그 줄·증상이 타당합니다. `fix-mismatched-types`는 `values` 체크에 `forbid: [{ stringLiteral: "2" }, { stringLiteral: "true" }]`를 더하고 문제 문장에 "변수의 타입은 그대로 두고 값만"을 명시해 우회를 막았습니다(수정 대상 8). 일부 체크 한계는 아래 남은 한계에 적습니다. |

## 1차 검토에서 지적한 항목 (모두 반영됨)

| # | 문제·파일 | 지적 | 고치는 방법 제안 |
|---|---|---|---|
| 1 | `go-basics.start.first-program.predict-println-values` (`01-first-program/exercises/008-predict-println-values.yaml` 힌트 2) | "`fmt.Println`은 값을 한 줄에 하나씩 출력해요"는 사실과 다릅니다. `Println`은 한 호출의 값을 공백으로 나눠 **한 줄에** 출력합니다. 바로 뒤 문장("한 호출이 몇 줄을 차지하나요?")과도 어긋납니다. | "`fmt.Println`은 한 번 부를 때마다 한 줄을 출력해요. 값이 여러 개면 한 줄에 이어서 출력해요"처럼 고칩니다. |
| 2 | `go.mc.const-reassign` (`content/misconceptions/go-02-values.yaml`), `02-conversion/lesson.mdx`(26·125행), `go-basics.values.conversion.mcq-const-reassign` 해설, `go-basics.values.conversion.fix-const-reassign` 힌트 1·`bugDescription` | Go 1.27.3이 내는 실제 컴파일 오류는 `cannot assign to rate (neither addressable nor a map index expression)`인데 `cannot assign to rate (declared const)`라고 적었습니다. `fix-const-reassign` 힌트 1의 "오류 메시지는 `maxItems`가 상수라서 값을 넣을 수 없다고 말해요"와 `bugDescription`의 "(상수에 대입할 수 없음)"도 실제 메시지에 없는 내용입니다. | 실제 오류 문구로 바꾸거나, 정확한 문구를 보장할 수 없으면 "`cannot assign to rate` 컴파일 오류가 나요"처럼 핵심만 적고 힌트·증상 설명도 실제 출력에 맞춥니다. |
| 3 | `go-basics.values.fmt.mcq-int-division` (`03-fmt/exercises/001-mcq-int-division.yaml` 힌트 3) | "10을 4로 나누면 2가 남고 2가 남아요. 몫은 2예요"는 문장이 깨져 있고(같은 말 반복) 몫과 나머지를 구분하지 못합니다. | "10을 4로 나누면 몫이 2, 나머지가 2예요"로 고칩니다. |
| 4 | `go-basics.values.conversion.fill-type-conversion` (`02-conversion/exercises/005-fill-type-conversion.yaml` 힌트 2·3) | 힌트 2가 두 빈칸의 정답(`float64(count)`, `int`)을 그대로 주고, 힌트 3이 오히려 원리 설명이라 단계가 뒤집혀 있습니다. | 힌트 2를 "첫 빈칸에는 `count`를 `float64`로 바꾸는 식, 둘째 빈칸에는 `back`의 타입 이름을 써요"처럼 좁히고, 구체적 답은 힌트 3으로 옮깁니다. |
| 5 | `go-basics.values.types.fill-type-names` (`01-types/exercises/005-fill-type-names.yaml` 힌트 2·3) | 힌트 2가 네 빈칸의 정답(`int`, `float64`, `string`, `bool`)을 그대로 나열하고, 힌트 3도 같은 내용을 반복합니다. | 힌트 2는 "오른쪽 값이 정수·소수·글자·참거짓 중 무엇인지 보고 그에 맞는 타입 이름을 떠올려요"로 바꾸고, 타입 이름은 마지막 힌트에 둡니다. |
| 6 | `go-basics.values.values-review.mcq-strconv-atoi` (`04-values-review/exercises/007-mcq-strconv-atoi.yaml` 힌트 1) | 힌트 1이 "`strconv` 패키지의 `Atoi`를 써요"라고 정답 보기 a의 함수 이름을 바로 말해 줍니다. | 힌트 1은 "문자열을 정수로 바꾸는 `strconv` 함수가 무엇인지 떠올려 보세요"로 바꾸고, `Atoi`·`Itoa` 비교는 2~3번째 힌트에서 다룹니다. |
| 7 | `go-basics.values.types.multi-var-declarations` (`01-types/exercises/003-multi-var-declarations.yaml` 힌트 1) | "`var` 뒤에 이름만 쓰고 타입이나 초기값을 빠뜨린 보기가 있는지 확인해 보세요"라고 하지만 그런 보기는 없습니다. 모든 보기에 타입이나 초기값 중 하나가 있습니다. | "초기값만 있고 타입이 없는 `var` 선언도 맞는 선언인지 확인해 보세요"로 고칩니다. |
| 8 | `go-basics.values.types.fix-mismatched-types` (`01-types/exercises/009-fix-mismatched-types.yaml` `values` 체크) | 체크가 `stringLiteral: 펜`과 `numberLiteral: "500.5"`만 요구해서, `var quantity string = "2"`·`var freeShipping string = "true"`처럼 값 대신 **선언 타입을 바꾸는** 풀이도 컴파일·출력·`values`를 모두 통과합니다. 선언 타입에 값을 맞추라는 문제 설명과 체크 설명("각 변수의 타입에 맞게 넣음")을 확인하지 못합니다. | 체크 `values`의 `forbid`에 `stringLiteral: "2"`, `stringLiteral: "true"`를 더해 타입을 문자열로 바꾸는 우회를 막거나, 문제 문장에 "변수의 타입은 그대로 두고 값만 고치세요"를 명시합니다. |
| 9 | `go-basics.values.fmt.fix-boundary-check` (`03-fmt/exercises/007-fix-boundary-check.yaml` `misconceptions`) | 버그는 경계 포함(`>` → `>=`) 문제인데 `go.mc.equality-single-equals`(`=` 대신 `==`를 씀)를 연결했습니다. 학습자가 경계를 틀렸을 때 엉뚱한 오개념이 보고됩니다. | 현재 목록에 맞는 오개념이 없으므로 `misconceptions: []`로 두거나, 경계 오개념을 새로 만들면 그것을 연결합니다. |
| 10 | `go-basics.values.fmt` 레슨·`go.mc.number-as-condition` (`03-fmt/lesson.mdx` 148행, `content/misconceptions/go-02-values.yaml`) | Pitfall의 `Actual`은 "`int`를 쓰면 `mismatched types` 컴파일 오류"라고 일반화했지만, 조건 자리에 `count`를 쓰면 `non-boolean condition in if statement`가 납니다(`mismatched types`는 `count && ok`처럼 논리 연산에 쓸 때). | "논리 연산에 쓰면 `mismatched types`, 조건 자리에 쓰면 `non-boolean condition` 오류가 나요"처럼 구분해 적습니다. |
| 11 | `go-basics.control.logic` 레슨 (`03-logic/lesson.mdx` 68~72행) | 예제가 `name != "" && name < "z"`일 때 "알파벳 소문자로 시작"을 출력하지만, 이 조건은 소문자로 시작하는지를 검사하지 않습니다(예: `"Zebra"`도 참). | 출력 문구를 "`z`보다 사전순으로 앞"처럼 조건과 맞게 바꾸거나, 조건을 실제로 확인하는 형태(예: `name >= "a" && name <= "z"`)로 바꿉니다. |
| 12 | `go-basics.control.if.fix-ticket-order` (`01-if/exercises/010-fix-ticket-order.yaml` `misconceptions`) | 버그는 이른 반환 조건의 순서(좁은 범위를 나중에 검사) 문제인데 `go.mc.deep-nesting-readable`, `go.mc.return-only-at-end`를 연결했습니다. 둘 다 이 버그의 원인과 맞지 않습니다. | `misconceptions: []`로 두거나, 조건 순서·가려짐에 맞는 오개념을 새로 연결합니다. |

## 수정 후 재검토

작성자가 고친 15개 파일(`008-predict-println-values.yaml`, `003-multi-var-declarations.yaml`, `005-fill-type-names.yaml`, `009-fix-mismatched-types.yaml`, `001-mcq-const-reassign.yaml`, `005-fill-type-conversion.yaml`, `007-fix-const-reassign.yaml`, `02-conversion/lesson.mdx`, `001-mcq-int-division.yaml`, `007-fix-boundary-check.yaml`, `03-fmt/lesson.mdx`, `007-mcq-strconv-atoi.yaml`, `010-fix-ticket-order.yaml`, `03-logic/lesson.mdx`, `content/misconceptions/go-02-values.yaml`)의 diff를 직접 읽어 아래 12개가 모두 반영됐는지 확인했습니다.

| # | 수정 대상 | 반영 확인 |
|---|---|---|
| 1 | `predict-println-values` 힌트 2 | "한 번 부를 때마다 한 줄을 출력해요. 값이 여러 개면 한 줄에 이어서 출력해요"로 바뀌어 `Println`의 실제 출력과 맞음 |
| 2 | 상수 대입 오류 문구(오개념·레슨 2곳·문제 2개) | `cannot assign to rate`로 고치고, 오개념 reality에 Go 1.27의 실제 메시지 `cannot assign to rate (neither addressable nor a map index expression)`을 병기함. `fix-const-reassign`의 `bugDescription`은 `cannot assign to maxItems`, 힌트 1은 "`maxItems`에 대입할 수 없다는 뜻"으로 실제 메시지와 맞음 |
| 3 | `mcq-int-division` 힌트 3 | "10을 4로 나누면 몫이 2, 나머지가 2예요"로 정리됨 |
| 4 | `fill-type-conversion` 힌트 2·3 | 힌트 1 원리 → 힌트 2 "첫 빈칸은 `float64`로 바꾸는 식, 둘째는 `back`의 타입 이름" → 힌트 3 `float64(count)`, `int` 순서로 바뀜 |
| 5 | `fill-type-names` 힌트 2·3 | 힌트 2를 값의 종류로 타입을 떠올리게 바꾸고, 타입 이름은 힌트 3에 둠 |
| 6 | `mcq-strconv-atoi` 힌트 1 | `Atoi` 직접 언급을 빼고 "문자열을 정수로 바꾸는 `strconv` 함수"로 바꿈. 힌트 2에서 `Atoi`·`Itoa`를 비교함 |
| 7 | `multi-var-declarations` 힌트 1 | "초기값만 있고 타입이 없는 `var` 선언도 맞는 선언인지"로 실제 보기(b, d)에 맞게 고침 |
| 8 | `fix-mismatched-types` 체크·지문 | 지문에 "변수의 타입은 그대로 두고 값만 고쳐서"를 넣고, `values` 체크에 `forbid: [{ stringLiteral: "2" }, { stringLiteral: "true" }]`를 더함. 정답 풀이의 문자열 리터럴(`"펜"`, 출력 문구)과 겹치지 않음 |
| 9 | `fix-boundary-check` 오개념 | `misconceptions: []`로 정리됨 |
| 10 | `number-as-condition`·`fmt` Pitfall | 오개념 reality와 레슨 `Actual` 모두 논리 연산(`count && ok` → `mismatched types`)과 조건 자리(`if count` → `non-boolean condition in if statement`)를 구분해 적음 |
| 11 | `logic` 레슨 예제 | 출력 문구가 "비어 있지 않고 z보다 사전순으로 앞"으로 바뀌어 `name != "" && name < "z"` 조건과 맞음 |
| 12 | `fix-ticket-order` 오개념 | `misconceptions: []`로 정리됨 |

12개 모두 의도대로 반영됐고, 수정 과정에서 새로 생긴 사실 오류·문장 문제·체크 충돌은 없습니다. 수정 대상 문제 11개(모듈 1 1개, 모듈 2 9개, 모듈 3 1개)와 관련 레슨 MDX·오개념 파일의 해당 부분을 모두 승인합니다.

## 승인 항목

이번 범위의 문제 80개(모듈 1 2개, 모듈 2 45개, 모듈 3 33개)와 개념 18개, 오개념 32개, 레슨 MDX 6개를 모두 승인합니다.

| 단원·파일 | 승인 문제 수 |
|---|---|
| 모듈 1 `first-program` | 새 문제 `predict-println-values` 포함 1개(기존 7개는 기존 승인) |
| 모듈 1 `variables` | 새 문제 `mcq-assign-twice` 포함 1개 |
| `values.types` | 11개(연습 10 + check 1) |
| `values.conversion` | 11개(연습 10 + check 1) |
| `values.fmt` | 11개(연습 10 + check 1) |
| `values.values-review` | 12개 |
| `control.if` | 11개(연습 10 + check 1) |
| `control.switch` | 11개(연습 10 + check 1) |
| `control.logic` | 11개(연습 10 + check 1) |

- 모듈 1 새 문제 2개: `010-mcq-assign-twice`는 보기·힌트·해설과 `go.mc.assign-cannot-change` 연결이 맞고, `008-predict-println-values`는 고친 힌트 2로 사실과 맞아 둘 다 승인합니다. 두 레슨 `practice.targetCount`(8·10)는 문제 수와 맞습니다.
- 레슨 MDX 6개: `types`, `conversion`, `fmt`, `if`, `switch`, `logic` 모두 승인합니다. `values-review`는 평가 단원으로 목표·요약·문항 구성이 맞습니다.
- 개념 18개: 요약·`doc` URL·개념-문제 태그가 모두 맞아 승인합니다.
- 오개념 32개: 정의·치료 위치가 맞고, 고친 `const-reassign`·`number-as-condition`도 실제 Go 동작과 맞아 승인합니다.

## 권장 사항과 남은 한계

- **오개념 연결 보완(권장).** `03-fmt/exercises/006-find-bug-comparison.yaml`의 원인 보기 둘이 연결된 오개념과 잘 맞지 않습니다. `int-condition`은 "`score`가 `int`라서 비교 결과가 늘 `false`"라고 하고(연결: `number-as-condition`), `single-equals`는 `score > 80`을 두고 "`=`가 아니라 `==`를 써야 해서"라고 해서 문장이 앞뒤가 맞지 않습니다(연결: `equality-single-equals`). 정답이 하나로 정해지는 데는 문제가 없지만, 줄을 맞힌 뒤 원인 보기를 고를 때 더 그럴듯한 오답으로 다듬기를 권합니다.
- **선행 개념 표기(권장).** 모듈 3의 `go.if.branches`·`go.logic.operators`·`go.logic.comparison`과 `if`·`logic` 레슨의 `prerequisites`에는 직접 쓰는 `go.fmt.comparison-logical`(비교 연산자와 bool)이 빠져 있습니다. 모듈 순서상 이미 배우지만, 개념의 `prerequisites`에 직접 선수를 적는 규칙에 맞춰 더하는 것을 권합니다. `fmt` 레슨의 `prerequisites`도 개념 `go.fmt.printing`의 `go.basics.println`을 적지 않았습니다.
- **모듈 3 `go.logic.comparison`의 범위.** 모듈 2의 `go.fmt.comparison-logical`과 비교 연산자·논리 연산자 내용이 겹칩니다. 모듈 3은 문자열 비교·조건 조합·단락 평가로 심화하는 의도로 보이므로 그대로 둘 수 있지만, 두 개념의 요약이 서로 다른 점을 더 분명히 하면 좋습니다.
- **`logic` `precedence` 예제 해설.** `03-logic/lesson.mdx`의 `walkthrough`가 세 줄 중 `!(3 > 2)`의 결과(`false`)를 설명하지 않습니다. 한 줄을 더하면 예제와 해설이 완전히 맞습니다.
- **`if.implement-parity-initializer`의 소스 체크 한계.** `shortVarDecl: r`과 `if: true`만 확인하므로 `r := n % 2`를 `if` 문 앞에 쓰고 `if r == 0`을 써도 통과합니다. 현재 소스 사실(`source.ts`)로는 초기화 문 위치를 구분할 수 없어 체크만으로는 "`if` 초기화 문" 기술을 강제할 수 없습니다. 분석기에 초기화 문 사실이 생기면 보강하고, 그 전까지는 알려진 한계로 둡니다.
- **`switch` 구현 문제의 소스 체크 한계.** `implement-size-tagless`의 `switch: true`는 `switch {`와 `switch true {`를 구분하지 못하고, `implement-season`의 `switch: true`는 표현식 `switch`와 태그 없는 `switch`를 구분하지 못합니다(태그 없는 `switch`에 `||`·`==`로 쓴 풀이도 통과). 동작과 개념은 맞지만, 문장이 요구한 형태를 체크가 강제하지는 못합니다. `implement-season`에 `forbid: [{ binaryOp: "||" }, { binaryOp: "==" }]` 정도를 더하면 표현식 `switch` 풀이를 더 잘 유도할 수 있습니다.
- **힌트 단계 미세 조정(권장).** `if.implement-parity-initializer` 힌트 2, `logic.find-bug-string-case` 힌트 2, `switch.fix-days-cases` 힌트 2는 3번째 힌트보다 구체적입니다. 정답 자체를 노출하지는 않아 승인했지만, 2번째 힌트를 조금 더 좁히고 3번째에 구체적 코드를 두는 편이 일관됩니다.
- **`values-review.fill-conversion`.** 레슨 `conversion.fill-type-conversion`과 같은 빈칸 문제(숫자만 다름)입니다. 평가에서 같은 기술을 다시 확인하는 의도로 보아 승인했지만, 다음에 손볼 때는 다른 상황(예: `ParseFloat` 결과나 `:=`와 `var` 혼용)으로 바꾸면 좋습니다.
- **`go.mc.string-int-convert`과 `int("65")`.** `values-review.mcq-strconv-atoi`의 오답 d(`int("65")`)를 `go.mc.implicit-conversion`에 연결했는데, 자동 변환 문제라기보다 명시적 변환 불가에 가깝습니다. 문항 오답으로는 타당하나 오개념 연결은 참고 수준입니다.

## 확인 결과

- 이번 검토에서 고친 콘텐츠 파일: 없음(검토자는 콘텐츠 파일을 수정하지 않음).
- 자동 검증(작성자 보고): 수정 전·후 모두 `pnpm content:check` 오류 0·경고 0. 수정 후 `pnpm content:check:run` 예제 21/21·출력 예측 12/12·코드 작성 38/38·버그 줄 찾기 4/4·줄 순서 5/5 통과, `pnpm content:report` 모든 단원 기준 충족.
- 검토자 실행 확인: `go1.27.3`으로 위 표의 코드를 저장소 밖 임시 폴더에서 컴파일·실행했습니다. 기대값 10개(`content/.generated/predict-expected.json`)는 문제 10개의 출력과 맞고, 수정 뒤 코드의 출력은 그대로입니다.
- 판정: **승인**. 1차 지적 12개를 모두 확인했고, 이번 범위의 문제 80개·개념 18개·오개념 32개·레슨 MDX 6개를 승인합니다. 아래 「권장 사항과 남은 한계」는 승인을 막지 않는 후속 제안입니다.
