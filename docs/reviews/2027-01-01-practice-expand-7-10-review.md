# Go 기초 모듈 7~10 연습 문제 확장 AI 교차 검토 기록 (2027-01-01)

예시 과정 `go-basics`의 모듈 7~10(맵과 문자열, 포인터와 구조체, 인터페이스와 오류, 동시성) 레슨마다 연습 문제를 10개에서 14개로 늘린 변경을 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.
기계 검증은 검토자가 직접 실행해 확인했고, 검토는 의미 품질(사실 정확성, 정답 하나, 힌트 단계, 개념·오개념 연결, 체크 일관성, 동시성 교수 내용의 정확성, 기존 문제와의 중복, 분량 분포)에 집중했습니다.
1차 검토에서 8개 항목의 수정이 필요하다고 판정했고, 작성자가 모두 고쳐 커밋(`8890c97`)한 뒤 다시 읽어 확인하고 **승인**했습니다. 검토자는 콘텐츠 파일을 고치지 않았습니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2027-01-01
- 판정: **승인**
- 관련 문서: [Go 기초 커리큘럼](/docs/design/go-curriculum.md), [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-004](/docs/decisions.md#g-004-소스-구조-검사--확정), [G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정), [G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정), [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [이전 검토 기록](/docs/reviews/2026-12-23-interfaces-concurrency-review.md)

## 검토 범위와 방법

| 대상 | 파일·항목 |
|---|---|
| 모듈 7~10 레슨 13개 | `maps`, `map-order`, `strings`, `pointers`, `structs`, `methods`, `embedding`, `interfaces`, `errors`, `wrapping`, `goroutines`, `channels`, `select`의 `lesson.yaml`(`practice.targetCount` 10→14) 13개 |
| 새 연습 문제 52개 | 레슨마다 `011`~`014` 4개: 개념 확인 1(`mcq_single`·`mcq_multi`·`true_false`), 코드 이해 1(`find_bug_line` 또는 `parsons`), `fix_bug` L2~3 1, `implement_function` L2~3 1 |
| 기존 문제 대조 | 같은 13개 레슨의 기존 연습 문제 130개(본문 check 포함)의 문체·구조·지문·코드 중복 비교 |
| 브랜치 변경 | 브랜치 `content/practice-expand-7-10` HEAD `8890c97`을 `origin/develop`과 비교(새 문제 52개와 `lesson.yaml` 13개 추가, 수정 후 변경 8개 파일). 평가 단원, 개념, 오개념, 레슨 MDX, 도구는 변경 없음 |
| 수정 후 변경 | 커밋 `8890c97`: 1차 지적 8건을 반영한 문제 파일 8개 |
| 검토 제외 | 변경되지 않은 평가 단원과 개념·오개념·레슨 MDX·도구 |

검토 절차:

1. 작성 대화를 보지 않고 `origin/develop` 기준 변경 diff와 새 문제 52개·바뀐 `lesson.yaml` 13개 전부, 같은 레슨의 기존 문제, [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), G-001~G-007, [Go 기초 커리큘럼](/docs/design/go-curriculum.md), 이전 검토 기록, `packages/exercise-kit/src/source.ts`(소스 검사 규칙), `types/fix-bug.ts`(토큰 편집 거리), `types/parsons.ts`, `types/find-bug-line.ts`, `types/predict-output.ts`, `types/fill-blank.ts`, `types/mcq.ts`, `code-checks.ts`(하네스·`reflect.DeepEqual` 비교), `packages/go-runner/analyzer/main.go`(사실 수집)를 읽었습니다.
2. 문제 52개마다 문장·보기·힌트 3단계·해설이 Go 1.27.3 사실과 맞는지, 정답이 하나로 정해지는지, 힌트 2가 정답을 드러내지 않는지, 코드 문제의 체크가 지문과 체크 설명이 요구한 기술을 실제로 확인하는지, `bugDescription`·증상·`symptomCheck`가 실제 실행 결과와 맞는지, 오개념 연결이 타당한지 봤습니다. 지문·증상·`bugDescription`·코드가 기존 문제(및 새 문제끼리)와 겹치는지 스크립트로 대조했습니다.
3. `fix_bug`는 모범 답안의 토큰 편집 거리를 `types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 토큰 규칙으로 계산해 `maxEditDistance`와 비교했습니다.
4. 13개 레슨마다 연습 문제 수·`targetCount` 일치, 주 개념별 문제 수와 가중치, 유형 구성비, 유형 다양성, 난이도 분포, L3 이상 문제 유무를 스크립트와 `content:report`로 확인했습니다.
5. 저장소 밖 임시 폴더(`mktemp -d`)에서 `go1.27.3`으로 아래 표의 코드를 직접 컴파일·실행해 문장과 실제 동작·오류 메시지를 대조했습니다. 동시성 코드는 출력이 같은지 3회 반복 실행했고, `parsons` 방해 줄 대체 코드도 직접 실행했습니다.
6. `pnpm content:check`, `pnpm content:check:run`, `pnpm content:check:run --frozen`, `pnpm content:report`를 직접 실행해 결과를 확인했습니다. 검토자는 콘텐츠·도구 파일을 수정하지 않았고 생성 파일도 바뀌지 않았습니다.
7. 수정 뒤 작성자가 고친 파일 8개(`8890c97`)의 diff와 현재 내용을 모두 다시 읽어 1차 지적 8건이 반영됐는지 확인하고, 새 `fix-reassign-receiver`의 실행 결과와 토큰 거리, 중복 검사, `content:check`·`content:check:run --frozen`·`content:report`를 다시 실행했습니다.

### 자동 검사 실행 결과 (수정 후)

| 검사 | 결과 |
|---|---|
| `pnpm content:check` | 오류 0개, 경고 0개 |
| `pnpm content:check:run --frozen` | 실행 검증(go1.27.3): 예제 87/87, 출력 예측 52/52, 코드 작성 193/193, 버그 줄 찾기 27/27, 줄 순서 28/28 통과(114,050ms), 오류 0개·경고 0개, 기대값 파일 최신 상태 확인 |
| `pnpm content:report` | 단원 35개, 승인 문제 443개, 기준 미달 단원 0개, 기준 위반 0건. 모든 단원 `✓`. 모듈 7~10 13개 레슨 모두 승인 14개·유형 9종·구성비 개념 29%·코드 29%·디버깅 14%·구현 14%·응용 14%·난이도 L1 2~3/L2 5~8/L3 2~5/L4 2, 레슨마다 L3 2개 이상. 모듈 7~10 연습 합계 182개(13×14) |
| `fix_bug` 모범 답안 토큰 편집 거리 | 모듈 7~10 13개 모두 `maxEditDistance` 이하(최소 여유 2, 수정 후 `fix-reassign-receiver` 9 ≤ 12) |
| 작업 트리 | 검토 기록 파일 외 변경 없음(`content:check:run --frozen`이 생성 파일을 바꾸지 않음) |

`fix_bug` 모범 답안 토큰 편집 거리(`types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 규칙으로 계산):

| 문제 | 모범 답안 거리 | `maxEditDistance` | 여유 | 판정 |
|---|---|---|---|---|
| `go-basics.maps-strings.maps.fix-nil-counts` | 5 | 9 | 4 | 통과 |
| `go-basics.maps-strings.map-order.fix-sort-direction` | 1 | 3 | 2 | 통과 |
| `go-basics.maps-strings.strings.fix-last-byte` | 13 | 15 | 2 | 통과 |
| `go-basics.structs.pointers.fix-missing-amp` | 1 | 3 | 2 | 통과 |
| `go-basics.structs.structs.fix-unkeyed-literal` | 2 | 4 | 2 | 통과 |
| `go-basics.structs.methods.fix-reassign-receiver` | 9 | 12 | 3 | 통과(지적 1 반영) |
| `go-basics.structs.embedding.fix-named-field` | 1 | 3 | 2 | 통과 |
| `go-basics.interfaces.interfaces.fix-pointer-method-set` | 1 | 3 | 2 | 통과 |
| `go-basics.interfaces.errors.fix-nil-error-method` | 15 | 19 | 4 | 통과 |
| `go-basics.interfaces.wrapping.fix-errors-is-compare` | 6 | 8 | 2 | 통과 |
| `go-basics.concurrency.goroutines.fix-go-done` | 4 | 8 | 4 | 통과 |
| `go-basics.concurrency.channels.fix-same-goroutine-send` | 8 | 10 | 2 | 통과 |
| `go-basics.concurrency.select.fix-missing-default` | 8 | 10 | 2 | 통과 |

### 실행·컴파일로 확인한 내용

| 확인한 코드 | 결과 (go1.27.3) | 쓰인 곳 |
|---|---|---|
| `var counts map[string]int; counts["go"]++` | panic `assignment to entry in nil map` | `fix-nil-counts` 증상·`bugDescription`·해설과 일치 |
| `p := x; *p = 20`(`x`는 `int`) | `invalid operation: cannot indirect p (variable of type int)` | `fix-missing-amp`의 `bugDescription`·해설과 일치 |
| `Point{3}` | `too few values in struct literal of type Point` | `fix-unkeyed-literal`의 `bugDescription`·해설과 일치 |
| `type Employee struct { Person Person; ... }; e.Name` | `e.Name undefined (type Employee has no field or method Name)` | `fix-named-field`의 `bugDescription`·해설과 일치 |
| 수정 후 `fix-reassign-receiver` 버그 코드 / 고친 코드 | `10` / `15` | 수정 후 지문·`bugDescription`·힌트·해설과 일치 |
| `var s Speaker = Dog{Name: "초코"}`(`*Dog` 수신자 `Speak`) | `cannot use Dog{…} …: Dog does not implement Speaker (method Speak has pointer receiver)` | `fix-pointer-method-set`의 `bugDescription`과 일치 |
| `var x any = 7; n := x.(string)` | panic `interface conversion: interface {} is int, not string` | `find-assert-wrong-type`의 `symptom`·`symptomCheck`·해설과 일치 |
| `find(true)`가 `nil` 오류를 돌려줄 때 `err.Error()` | panic `runtime error: invalid memory address or nil pointer dereference` | `fix-nil-error-method`의 `bugDescription`·해설과 일치 |
| `if p == nil { sum += *p }` | panic `runtime error: invalid memory address or nil pointer dereference` | `find-nil-sum`의 `symptom`·`symptomCheck`와 일치 |
| 같은 고루틴 `ch <- 42` 뒤 `<-ch` / 빈 채널에 `default` 없는 `select` | `fatal error: all goroutines are asleep - deadlock!` | `fix-same-goroutine-send`·`fix-missing-default`의 증상과 일치 |
| 버그 코드 출력: `fix-last-byte`, `find-split-separator`, `find-delete-wrong-key`, `find-pointer-alias`, `find-constructor-name`, `find-pointer-value-method`, `find-mutex-copy-receiver`, `fix-sort-direction`, `find-extra-unwrap`, `find-ok-reuse`, `fix-go-done` | `152`, `g-o-,-m-a-p-,-s-t-r-i-n-g`, `2 2`, `api api`, `guest 0`, `1`, `0`, `[c b a]`, `<nil>`, `1 true`/`0 true`, `done`(3회 모두) | 각 증상 문장·`symptomCheck`·`bugDescription`과 일치 |
| `fix-go-done` 고친 코드 3회 | 매번 `worker` 다음 `done` | 순서 고정·해설과 일치 |
| `parsons` 방해 줄 대체: `map-sharing`, `handle-error`, `indexed-squares` | `2 0`(≠`3 2`), `undefined: err` 컴파일 오류, `panic: runtime error: index out of range [2] with length 0` | 방해 줄이 체크에 실패, 해설과 일치. 정답 순서는 `3 2`, `값: 12`, `[1 4 9]`로 3회 모두 같음 |
| `errors.New("") == nil`, `time.After(10ms)` 채널 두 번째 수신, `wg.Done()` 초과 호출 | `false`, 50ms까지 값 없음(채널 안 닫힘), panic `sync: negative WaitGroup counter` | `mcq-multi-error-create`, `tf-after-not-closed`, `mcq-waitgroup-usage` 해설과 일치 |
| `implement`·`fix_bug` 26개 시작/버그 코드와 모범 답안 | `content:check:run`에서 모범 답안 전부 통과, 시작/버그 코드 전부 하나 이상 실패, 전부 `gofmt` 형식 | 코드 문제 체크·고정 형식과 일치 |

## 1차 검토에서 지적한 항목 (모두 반영됨)

| # | 심각도 | 문제·파일:행 | 지적 | 반영 확인 |
|---|---|---|---|---|
| 1 | 중간 | `08-structs/lessons/03-methods/exercises/013-fix-reassign-receiver.yaml` 8·10행 (기존 `007-fix-pointer-receiver.yaml` 8·10행과 동일) | 지문과 `bugDescription`이 같은 레슨의 기존 문제 `fix-pointer-receiver`와 글자까지 같음(`c.Add(4)`로 `c.N`을 `5`로 만들고 `5`를 출력하려는데 `1`이 출력됨). 구조체 `Counter`, 메서드 `Add`, 값, 개념, 유형, 난이도, 출력 체크까지 겹쳐 학습자가 같은 문장의 문제를 두 번 풀게 됨. | `Score.Points`와 `Bonus(5)`로 `10`→`15`를 출력하는 별도 시나리오로 지문·`bugDescription`·힌트·해설을 모두 다시 씀. 기존 문제와 지문·코드가 겹치지 않음을 스크립트로 확인. 버그 코드 `10`, 고친 코드 `15` 실행 확인. `maxEditDistance`는 12로 올렸고 새 토큰 거리 9 ≤ 12(여유 3). |
| 2 | 중간 | `07-maps-strings/lessons/02-map-order/exercises/014-implement-values-in-key-order.yaml` 8~11·43~47행 | `empty` call 체크가 `want: ['[]int{}']`이고 하네스는 `reflect.DeepEqual` 비교라, 빈 맵에서 `var values []int`에 `append`해 `nil`을 돌려주는 자연스러운 정답이 실패함. 지문이 빈 맵의 반환 형태를 말하지 않음. | 지문 11행에 "빈 맵이면 빈 슬라이스 `[]int{}`를 돌려주세요."를 추가해 체크와 일치. |
| 3 | 중간 | `10-concurrency/lessons/02-channels/exercises/014-implement-fill-drain.yaml` 8~11·41~45행 | `empty` call 체크가 `want: ['[]int{}']`인데 지문은 "`range`로 받아 `append`하세요"만 말해 `var out []int` 풀이가 빈 입력에서 `nil`을 돌려줘 실패함. | 지문 11행에 "빈 슬라이스면 빈 슬라이스 `[]int{}`를 돌려주세요."를 추가해 체크와 일치. |
| 4 | 낮음 | `07-maps-strings/lessons/02-map-order/exercises/011-mcq-sort-keys-method.yaml` 30행 | 힌트 2가 정답 보기 a의 핵심 코드(`keys := make([]string, 0, len(m))`, `append`, `sort.Strings(keys)`)를 그대로 제시해 정답이 드러남. | 힌트 2를 길이 0·`sort.Strings`에 키 슬라이스를 넘긴다는 원리 수준으로 낮추고, 정확한 코드는 힌트 3에만 둠. |
| 5 | 낮음 | `10-concurrency/lessons/03-select/exercises/013-fix-missing-default.yaml` 51행 | 힌트 2가 정답 구문 `default`를 그대로 말해 수정할 키워드를 미리 드러냄. | 힌트 2에서 `default`를 빼고 "준비된 `case`가 없을 때 기다리지 않고 바로 실행할 `case`를 추가해야 해요"로 낮춤. `default:`와 출력 코드는 힌트 3에만 남음. |
| 6 | 낮음 | `07-maps-strings/lessons/01-maps/exercises/013-fix-nil-counts.yaml` 8행과 40~48행 | source 체크가 `call: make`, `shortVarDecl: counts`, `forbid: varDecl: counts`를 요구하지만 체크 설명에만 있고 지문은 "버그를 고치세요"뿐임. `counts := map[string]int{}`라는 올바른 수정이 실패함. | 지문 8행에 "`range`로 단어를 도는 반복은 그대로 두고, `make`로 맵을 만들어 `counts :=`처럼 `:=`로 선언하도록"을 추가해 source 체크 요구와 일치. |
| 7 | 낮음 | `07-maps-strings/lessons/01-maps/exercises/011-mcq-multi-lookup-ok.yaml` 8·20~21·37행 | 맵 값 타입을 밝히지 않았는데 보기 d("키가 맵에 없으면 `v`에는 `nil`")를 틀리다고 하고 해설이 "`nil`이 아니라 값 타입의 제로 값"이라고 단정함. 값 타입이 포인터 등이면 보기 d가 참이 될 수 있어 모호함. | 지문 8행을 "`map[string]int` 맵 `m`에서"로 고치고 해설 37행을 "`map[string]int`에서 없는 키의 `v`는 `nil`이 아니라 `int`의 제로 값 `0`"으로 수정해 보기 d가 확실히 거짓이 되고 정답 집합이 하나로 정해짐. |
| 8 | 낮음 | `08-structs/lessons/03-methods/exercises/011-mcq-pointer-receiver-field.yaml` 15~16·25행 | 보기 b(포인터 수신자가 복사본을 받는다는 오해)에 `go.mc.value-receiver-mutates`(값 수신자가 원본을 바꾼다는 오해)를 연결해 방향이 반대인 오해의 치료가 제시됨. | 보기 b의 `misconception` 연결을 제거하고 `misconceptions` 목록을 `[]`로 정리. `rationale`과 정답·해설은 그대로 타당함. |

## 수정 후 재검토

작성자가 고친 문제 파일 8개(`8890c97`)의 diff와 현재 내용을 모두 다시 읽어 위 8개 항목이 의도대로 반영됐는지 확인했습니다. 수정 과정에서 새로 생긴 사실 오류·문장 문제·체크 충돌·중복은 없었고, 수정한 `fix-reassign-receiver`는 지문·`bugDescription`·힌트·해설의 이름과 값(`Score`, `Points`, `Bonus(5)`, `10`→`15`)이 모두 일치하며 버그 코드는 `10`, 모범 답안은 `15`를 출력합니다. 토큰 편집 거리도 다시 계산해 9 ≤ 12임을 확인했습니다. 수정 후 `pnpm content:check`(오류 0·경고 0), `pnpm content:check:run --frozen`(예제 87/87·출력 예측 52/52·코드 작성 193/193·버그 줄 찾기 27/27·줄 순서 28/28), `pnpm content:report`(단원 35개·승인 문제 443개·기준 위반 0건)도 다시 통과했습니다.

## 항목별 판단

| 항목 | 판단 | 내용 |
|---|---|---|
| 문제 문장·보기·해설의 정확성 | 승인 | 1차 지적(중복 시나리오, 빈 슬라이스 요구, 맵 값 타입 모호성)이 모두 반영됐습니다. 모든 문제가 정답을 하나로 정하고, 실행 결과·해설과 맞습니다. |
| 힌트 단계 | 승인 | 1단계 개념 → 2단계 좁히기 → 3단계 구체적 단서 순서입니다. `mcq-sort-keys-method`·`fix-missing-default`의 힌트 2 답 노출을 원리 수준으로 낮추고 구체적 코드는 힌트 3에만 두었습니다. |
| 개념 정확성·범위 | 승인 | 모든 새 문제의 주 개념이 레슨 주 개념과 일치하고 가중치 1이며, 개념 분포가 레슨마다 균형(4~7개, 기준 3 이상)을 이룹니다. |
| 오개념 | 승인 | 참조한 오개념 ID가 모두 존재하고 사용이 타당합니다. `mcq-pointer-receiver-field`의 방향이 반대인 연결도 제거됐습니다. |
| 코드 문제·체크 | 승인 | 실행 검증·`starter`/`buggy` 실패·모범 답안 통과·숨겨진 사례·`symptomCheck`·`fixedCode`·파슨스 방해 줄 대체가 타당합니다. source 체크 요구가 지문·체크 설명과 일치합니다(지적 6 반영). `maxEditDistance` 13개 모두 모범 답안 거리 이상이고 최소 여유 2입니다. |
| 분포·분량 기준 | 승인 | 13개 레슨 모두 연습 14개·`targetCount` 14, 구성비 29/29/14/14/14%(기준 30/30/15/15/10 ±10%p), 유형 9종·최다 유형 29%, 주 개념별 4~7개, 난이도 L1 2~3/L2 5~8/L3 2~5/L4 2, 레슨마다 L3 2개 이상입니다. |
| 동시성 정확성·결정성 | 승인 | 고루틴 인덱스 분리·`wg.Wait()`·채널 버퍼와 FIFO·교착 증상·`time.After` 동작·뮤텍스 복사 서술이 실제 Go 1.27.3 동작과 일치하고 출력이 결정적입니다(반복 실행 확인). |

## 승인 항목

이번 범위의 새 연습 문제 52개와 변경된 `lesson.yaml` 13개를 모두 승인합니다.

| 단원·파일 | 승인 새 문제 수 |
|---|---|
| `maps-strings.maps` | 4개(`011`~`014`) |
| `maps-strings.map-order` | 4개(`011`~`014`) |
| `maps-strings.strings` | 4개(`011`~`014`) |
| `structs.pointers` | 4개(`011`~`014`) |
| `structs.structs` | 4개(`011`~`014`) |
| `structs.methods` | 4개(`011`~`014`) |
| `structs.embedding` | 4개(`011`~`014`) |
| `interfaces.interfaces` | 4개(`011`~`014`) |
| `interfaces.errors` | 4개(`011`~`014`) |
| `interfaces.wrapping` | 4개(`011`~`014`) |
| `concurrency.goroutines` | 4개(`011`~`014`) |
| `concurrency.channels` | 4개(`011`~`014`) |
| `concurrency.select` | 4개(`011`~`014`) |

- 새 연습 문제 52개: 레슨마다 개념 확인 1·코드 이해 1·`fix_bug` 1·`implement_function` 1의 구성과 정답·힌트·해설·체크가 모두 맞아 승인합니다.
- `lesson.yaml` 13개: `practice.targetCount: 14`가 각 레슨 연습 문제 14개와 일치해 승인합니다.
- `fix_bug`의 `maxEditDistance` 13개는 모두 모범 답안 토큰 거리 이상이라 정답 감점이 없습니다.

## 권장 사항과 남은 한계

승인을 막는 남은 문제는 없습니다. 다음은 후속으로 참고할 사항입니다.

- **프로그램 전체 `fix_bug`의 체크 한계(참고).** `fix-nil-error-method`는 stdout 체크만 있어 `err` 확인 없이 `"오류 없음"`을 바로 출력하는 제출도 통과합니다. 기존 프로그램 문제(예: `fix-sort-direction`, `fix-missing-amp`)와 같은 G-005의 한계이고, `source` 체크(`if: true`)를 더하면 더 단단해집니다.
- **동시성 `source` 체크 한계(참고).** 분석기가 `go` 문을 사실로 수집하지 않아 `implement-even-count`의 고루틴 사용과 `implement-fill-drain`의 "고루틴 없이"는 체크로 확인하지 못합니다. 현재는 출력·`wg` 호출·`make`·`close`·`range` 체크로 확인합니다.
- **오개념 파일 문구(참고, 변경 범위 밖).** `go.mc.map-zero-value-present`의 `statement`는 "제로 값이 나오면 키가 있다고 생각함"이지만 레슨 `Pitfall`과 이번 문제 보기 c는 "값이 0이면 키가 없다고 생각함"에 해당합니다. 이번 브랜치에서 바뀐 파일은 아니므로 승인을 막지는 않으나, 문구를 맞추면 오개념 치료가 더 정확해집니다.

## 확인 결과

- 이번 검토에서 고친 콘텐츠 파일: 없음(검토자는 콘텐츠 파일을 수정하지 않았고, 이 검토 기록만 갱신했습니다).
- 자동 검증: 수정 후 `pnpm content:check` 오류 0·경고 0, `pnpm content:check:run --frozen` 예제 87/87·출력 예측 52/52·코드 작성 193/193·버그 줄 찾기 27/27·줄 순서 28/28 통과, `pnpm content:report` 단원 35개·승인 문제 443개·기준 위반 0건(모듈 7~10 연습 182개).
- 검토자 실행 확인: 수정 후 `fix-reassign-receiver`는 새 시나리오로 버그 코드 `10`, 고친 코드 `15`를 출력하고 토큰 거리 9 ≤ `maxEditDistance` 12임을 확인했습니다. 나머지 코드는 `go1.27.3`으로 저장소 밖 임시 폴더에서 컴파일·실행해 위 「실행·컴파일로 확인한 내용」 표를 확인했고, `fix_bug` 토큰 거리는 `packages/exercise-kit/src/types/fix-bug.ts`와 같은 규칙으로 계산했습니다.
- 판정: **승인**. 1차 지적 8건을 모두 확인했고, 이번 범위의 새 연습 문제 52개와 `lesson.yaml` 13개를 승인합니다. 남은 문제는 없습니다.
