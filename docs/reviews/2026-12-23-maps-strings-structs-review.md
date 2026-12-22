# Go 기초 맵·문자열과 포인터·구조체 AI 교차 검토 기록 (2026-12-23)

예시 과정 `go-basics`의 모듈 7(맵과 문자열)·모듈 8(포인터와 구조체) 콘텐츠를 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.
기계 검증은 검토자가 직접 실행해 확인했고, 검토는 의미 품질(사실 정확성, 정답 하나, 힌트 단계, 개념·오개념 연결, 체크 일관성, 레슨 본문)에 집중했습니다.
1차 검토에서 9개 항목의 수정이 필요하다고 판정했고, 작성자가 모두 고쳐 커밋(`bf1be41`)한 뒤 다시 읽어 확인하고 **승인**했습니다. 검토자는 콘텐츠 파일을 고치지 않았습니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2026-12-23
- 판정: **승인**
- 관련 문서: [Go 기초 커리큘럼](/docs/design/go-curriculum.md), [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-004](/docs/decisions.md#g-004-소스-구조-검사--확정), [G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정), [G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정), [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [이전 검토 기록](/docs/reviews/2026-12-23-loops-functions-slices-review.md)

## 검토 범위와 방법

| 대상 | 파일·항목 |
|---|---|
| 모듈 7 개념·오개념 | `content/concepts/go-07-maps-strings.yaml`(9개), `content/misconceptions/go-07-maps-strings.yaml`(18개) |
| 모듈 7 레슨 3개 | `maps`, `map-order`, `strings`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 33개(본문 check 3개 포함) |
| 모듈 8 개념·오개념 | `content/concepts/go-08-structs.yaml`(9개), `content/misconceptions/go-08-structs.yaml`(18개) |
| 모듈 8 레슨 4개·평가 | `pointers`, `structs`, `methods`, `embedding`의 `lesson.yaml`·`lesson.mdx`, 연습 문제 44개(본문 check 4개 포함), `structs-review`의 `lesson.yaml`·`lesson.mdx`, 문항 21개(작업 트리에 추가된 `013`~`021` 모듈 7 문제 9개 포함) |
| 작업 트리 변경 | `content/.generated/predict-expected.json`(모듈 7~8 기대값 11개), `content/.published-slugs.txt`(새 개념·모듈·학습 slug), `content/courses/go-basics/course.yaml`(`modules`에 `maps-strings`·`structs` 추가) |
| 수정 후 변경 | 브랜치 `content/go-basics-g3` 커밋 `bf1be41`: 1차 지적 9건을 반영한 파일 11개(문제 9개, 레슨 MDX 2개) |

검토 절차:

1. 작성 대화를 보지 않고, `origin/develop` 기준 변경 diff와 위 파일 전부, 모듈 1~6의 기존 레슨·문제(문체와 구조 비교), concept·misconception 파일, [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), G-001~G-007, 이전 검토 기록, `packages/exercise-kit/src/source.ts`(소스 검사 규칙)와 `types/fix-bug.ts`(토큰 편집 거리), `types/parsons.ts`를 읽었습니다.
1. 문제 98개마다 문장·보기·힌트 3단계·해설이 Go 사실과 맞는지, 정답이 하나로 정해지는지, 힌트가 정답을 너무 일찍 드러내지 않는지, 코드 문제의 체크가 문장이 요구한 기술을 실제로 확인하는지 봤습니다. `fix_bug`는 모범 답안의 토큰 편집 거리를 `types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 규칙으로 계산해 `maxEditDistance`와 비교했습니다.
1. 개념 18개의 요약·정의·`doc` URL·선수 관계·`remediation.lessonSection`을 확인하고, 레슨 MDX 8개(평가 포함)의 절 순서, `lesson.yaml` 목표와의 대조, 실행 예제, `Pitfall`과 오개념 정의의 대응, 한국어 문체를 봤습니다. 개념·오개념·Pitfall·ConceptLink·InlineExercise·평가 `reviewed` 개념의 참조 무결성은 스크립트로 대조했습니다.
1. 저장소 밖 임시 폴더(`mktemp -d`)에서 `go1.27.3`으로 아래 표의 코드를 직접 컴파일·실행해 문장과 실제 동작·오류 메시지를 대조했습니다.
1. `pnpm content:check`, `pnpm content:check:run`, `pnpm content:check:run --frozen`, `pnpm content:report`를 직접 실행해 결과를 확인했습니다. 검토자는 콘텐츠·도구 파일을 수정하지 않았고 생성 파일도 바뀌지 않았습니다.
1. 수정 뒤 작성자가 고친 파일 11개(`bf1be41`)를 모두 다시 읽어 1차 지적 9건이 반영됐는지 확인하고, `fix_bug` 토큰 거리와 `content:check`·`content:check:run --frozen`·`content:report`를 다시 실행했습니다.

### 자동 검사 실행 결과 (수정 후)

| 검사 | 결과 |
|---|---|
| `pnpm content:check` | 오류 0개, 경고 0개 |
| `pnpm content:check:run --frozen` | 실행 검증(go1.27.3): 예제 69/69, 출력 예측 43/43, 코드 작성 132/132, 버그 줄 찾기 13/13, 줄 순서 20/20 통과(74,913ms), 오류 0개·경고 0개, 기대값 파일 최신 상태 확인 |
| `pnpm content:report` | 단원 28개, 승인 문제 310개, 기준 미달 단원 0개, 기준 위반 0건. 모듈 7~8 단원 모두 `✓`(각 레슨 승인 10개·유형 8~9종·난이도 L3 이상 포함, `structs-review` 출제 20/풀 21) |
| `fix_bug` 모범 답안 토큰 편집 거리 | 모듈 7~8 15개 모두 `maxEditDistance` 이하(수정 후 `fix-double-shared` 13 ≤ 14) |
| 작업 트리 | 검토 기록 파일 외 변경 없음(`content:check:run --frozen`이 생성 파일을 바꾸지 않음) |

### 실행·컴파일로 확인한 내용

| 확인한 코드 | 결과 (go1.27.3) | 쓰인 곳 |
|---|---|---|
| `var p Person; fmt.Println(p)`, `Person{Name: "고퍼"}` | `{ 0}`, `{고퍼 0}` | `02-structs` walkthrough와 일치 |
| `Point{1,2}`을 `Pair`에 대입(`var q Pair = p`) | `cannot use p (variable of struct type Point) as Pair value in variable declaration` | 수정 후 `02-structs` 레슨 인용문과 일치(지적 2 반영) |
| `Box{Size: 1}.Grow()` | `cannot call pointer method Grow on Box` | `03-methods`는 컴파일 오류라고만 설명해 일치 |
| `var m map[string]int; m["a"] = 1` | panic `assignment to entry in nil map` | `go.mc.map-nil-assign`·`fix-nil-map-assign`과 일치 |
| `var p *int; _ = *p` | panic `runtime error: invalid memory address or nil pointer dereference` | `go.mc.nil-pointer-deref-ok`·`fix-pointer-nil`과 일치 |
| `s, err := strconv.Itoa(7)` | `assignment mismatch: 2 variables but strconv.Itoa returns 1 value` | `check-01-itoa`의 "컴파일 오류" 설명과 일치 |
| 임베딩 `Dog` 예제(`d.Name`, `d.Speak()`, `d.Rename`, `d.Animal.Name`) | `고퍼 포메라니안` / `고퍼이(가) 소리를 내요` / `지수 지수` | `04-embedding` 예제·해설과 일치 |
| `new(Config)` `%q %d`, `&Config{Host: "localhost", Port: 8080}` | `"" 0`, `localhost 8080` | `new-zero` 예제·해설과 일치 |
| `len("Go한글")`, `s[0]`, `s[2]`, `"고퍼"[0]`, `range "가나"` | `8`, `71`, `237`, `234`, `0 가`/`3 나` | `03-strings`·`15-review` 예제·문제와 일치 |
| 버그 코드 실행: `fix-range-key`, `fix-double-shared`, `fix-rune-count`, `fix-trim-parts`, `fix-purge-zeros`, `fix-pointer-inc`, `fix-struct-copy-arg`, `fix-struct-shift`, `fix-pointer-receiver`, `fix-accounts-methods`, `fix-constructor-default`, `fix-client-defaults`, `fix-embedding-ids` | `[alpha beta]`, `2 2`/`3`, `6`, `10`, `3`, `5`, `20`, `1 1`, `1`, `100 50`, `localhost 1`, `"" -1`, `1 2` | 모두 `bugDescription`·증상 문장과 일치 |
| `parsons` 방해 줄 대체(`wrong-del`, `wrong-split`, `wrong-call`, `wrong-tmp`, `no-score`, `value-add`, `named-field`, `no-space`) | 모두 체크 실패(출력 불일치 또는 컴파일 오류) | `content:check:run` 통과와 별개로 해설의 실패 설명 확인 |

`fix_bug` 모범 답안 토큰 편집 거리(`types/fix-bug.ts`의 `goTokens`·`tokenEditDistance`와 같은 규칙으로 계산):

| 문제 | 모범 답안 거리 | 수정 후 `maxEditDistance` | 판정 |
|---|---|---|---|
| `go-basics.maps-strings.map-order.fix-double-shared` | 13 | 14 | 통과(지적 1 반영) |
| `go-basics.maps-strings.maps.fix-nil-map-assign` | 5 | 5 | 통과 |
| `go-basics.maps-strings.maps.fix-purge-zeros` | 6 | 6 | 통과 |
| `go-basics.maps-strings.map-order.fix-range-key` | 2 | 4 | 통과 |
| `go-basics.maps-strings.strings.fix-rune-count` | 6 | 8 | 통과 |
| `go-basics.maps-strings.strings.fix-trim-parts` | 5 | 6 | 통과 |
| `go-basics.structs.pointers.fix-pointer-inc` | 7 | 12 | 통과 |
| `go-basics.structs.pointers.fix-pointer-nil` | 2 | 10 | 통과 |
| `go-basics.structs.structs.fix-struct-copy-arg` | 2 | 8 | 통과 |
| `go-basics.structs.structs.fix-struct-shift` | 7 | 16 | 통과 |
| `go-basics.structs.methods.fix-pointer-receiver` | 1 | 4 | 통과 |
| `go-basics.structs.methods.fix-accounts-methods` | 12 | 24 | 통과 |
| `go-basics.structs.embedding.fix-constructor-default` | 4 | 6 | 통과 |
| `go-basics.structs.embedding.fix-embedding-ids` | 12 | 24 | 통과 |
| `go-basics.structs.structs-review.fix-client-defaults` | 18 | 30 | 통과 |

## 1차 검토에서 지적한 항목 (모두 반영됨)

| # | 문제·파일 | 지적 | 고친 내용·반영 확인 |
|---|---|---|---|
| 1 | `02-map-order/exercises/009-fix-double-shared.yaml` | `maxEditDistance: 10`보다 모범 답안 토큰 거리 13이 커서 정답이 감점됨 | `maxEditDistance`를 14로 올림. 거리 13 이하로 정답 감점 없음 |
| 2 | `08-structs/lessons/02-structs/lesson.mdx` 161행 | 대입 오류 인용 `cannot use p (variable of type Point) as Pair value`가 실제 Go 1.27.3 메시지와 다름 | `cannot use p (variable of struct type Point) as Pair value in variable declaration`으로 수정해 실제 메시지와 일치 |
| 3 | `02-map-order/exercises/010-implement-sorted-entries.yaml` | source 체크가 요구하는 `fmt.Sprintf`·`append`·`range`가 지문·설명에 없어 다른 올바른 풀이가 실패 | 지문에 `sort.Strings`·`range`·`fmt.Sprintf`·`append` 요구를 추가하고 설명도 "`fmt.Sprintf`와 `append`로 결과를 만듦"으로 맞춤 |
| 4 | `02-map-order/exercises/008-implement-sorted-keys.yaml` | source 체크의 `make`·`range`·`sort.Strings` 요구가 지문·설명에 빠짐 | 지문에 `make`·`range`·`sort.Strings` 사용을 추가하고 설명에 `range`를 더함 |
| 5 | `03-methods/exercises/008-implement-method-bump.yaml` | source 체크가 변수 이름 `c`의 `c.Inc`·`c.Value`를 요구하지만 지문에 변수 이름이 없음 | 지문을 "`c := Counter{N: n}`을 만들고 `c.Inc()`를 두 번 불러 `c.Value()`로 돌려주는"으로 수정해 체크와 일치 |
| 6 | `01-maps/exercises/010-implement-count-words.yaml`, `03-strings/exercises/008-implement-reverse-runes.yaml`, `03-strings/exercises/010-implement-safe-prefix.yaml` | source 체크가 요구하는 `range`·`for`·`len`을 지문이 말하지 않아 다른 올바른 풀이가 실패 | 각 지문에 "`range`로 단어를 돌며", "`for` 반복문을 써서", "범위는 `if`와 `len`으로 확인하세요"를 추가해 체크와 일치 |
| 7 | `02-map-order/lesson.mdx` 50행 | "빈 문자열 앞뒤로 키가 붙어요"가 `append` 동작과 다름 | "빈 문자열들 뒤에 키가 붙어요"로 수정해 실제 동작과 일치 |
| 8 | `01-maps/exercises/005-fill-lookup-ok.yaml` | 힌트 2가 빈칸 정답 `v, ok := m["사과"]`를 그대로 주고 힌트 3이 반복함 | 힌트 2를 "맵 읽기를 두 변수로 받으면 두 번째 변수가 키의 존재 여부를 알려 줘요"라는 원리로 낮추고 정확한 답은 힌트 3에만 둠 |
| 9 | `03-methods/exercises/005-fill-method-call.yaml` | 힌트 2가 빈칸 정답 `c.Inc()`를 그대로 주고 힌트 3이 반복함 | 힌트 2를 "주소가 있는 변수에서는 `&`를 쓰지 않고 포인터 수신자 메서드를 바로 불러요"로 낮추고 정확한 호출은 힌트 3에만 둠 |

## 수정 후 재검토

작성자가 고친 11개 파일(`bf1be41`)의 diff를 직접 읽어 위 9개 항목이 모두 의도대로 반영됐는지 확인했습니다. 수정 과정에서 새로 생긴 사실 오류·문장 문제·체크 충돌은 없었고, `fix_bug` 토큰 거리 다시 계산에서도 `maxEditDistance`를 넘는 문제는 없었습니다. `pnpm content:check`(오류 0·경고 0), `pnpm content:check:run --frozen`(예제 69/69·출력 예측 43/43·코드 작성 132/132·버그 줄 찾기 13/13·줄 순서 20/20), `pnpm content:report`(기준 위반 0건)도 수정 후 다시 통과했습니다.

## 항목별 판단

| 항목 | 판단 | 내용 |
|---|---|---|
| 문제 문장·보기·해설의 정확성 | 승인 | 1차 지적(compile 오류 인용, 레슨 `append` 설명, source 체크 지문·설명)이 모두 실제 동작과 메시지에 맞게 수정됐습니다. 모든 문제가 정답을 하나로 정하고, 실행 결과·해설과 맞습니다. |
| 힌트 단계 | 승인 | 1단계 개념 → 2단계 좁히기 → 3단계 구체적 단서 순서입니다. `fill-lookup-ok`·`fill-method-call`의 2단계 답 노출을 원리 수준으로 낮추고 구체적 답을 3단계로 옮겼습니다. |
| 개념 정확성·범위 | 승인 | 개념 18개의 요약·`doc` URL·선수 관계·문제 태그가 맞습니다. 모듈 7 개념의 선수 관계는 모듈 1~6만 참조하고, 모듈 8 선수 관계는 모듈 1~6·8 개념으로 자연스럽게 이어집니다. |
| 레슨 MDX | 승인 | 절 순서(레슨 12개 절, 평가 4개 절), `lesson.yaml` 목표 대응, 실행 예제, `Pitfall`과 주 개념 오개념의 대응, 한국어 문체가 모두 맞습니다. |
| 오개념 | 승인 | 36개의 `statement`/`reality`와 `remediation.lessonSection`이 사실과 맞고, 문제·보기·방해 줄의 오개념 연결도 타당합니다. |
| 코드 문제·체크 | 승인 | 실행 검증·`starter`/`buggy` 실패·숨겨진 사례·`symptomCheck`·파슨스 방해 줄 대체가 타당합니다. `maxEditDistance` 15개가 모두 모범 답안 거리 이상이고 source 체크와 지문·설명이 일치합니다. |
| 모듈 8 평가 | 승인 | `concepts.reviewed` 18개(모듈 8 9개 + 모듈 7 9개)를 모든 문항이 하나 이상(가중치 1) 다루고, 풀 21문항·출제 20문항, 유형·난이도와 `lesson.yaml`/MDX의 목표·요약이 맞습니다. |

## 승인 항목

이번 범위의 문제 98개(모듈 7 33개, 모듈 8 44개 + 평가 21개), 개념 18개, 오개념 36개, 레슨 MDX 8개를 모두 승인합니다.

| 단원·파일 | 승인 문제 수 |
|---|---|
| `maps-strings.maps` | 11개(연습 10 + check 1) |
| `maps-strings.map-order` | 11개(연습 10 + check 1) |
| `maps-strings.strings` | 11개(연습 10 + check 1) |
| `structs.pointers` | 11개(연습 10 + check 1) |
| `structs.structs` | 11개(연습 10 + check 1) |
| `structs.methods` | 11개(연습 10 + check 1) |
| `structs.embedding` | 11개(연습 10 + check 1) |
| `structs.structs-review` | 21개(모듈 8 문항 12 + 나중에 더한 모듈 7 문항 9) |

- 레슨 MDX 8개: `maps`·`map-order`·`strings`·`pointers`·`structs`·`methods`·`embedding`·`structs-review` 모두 목표·절 구성·예제·Pitfall·요약이 맞아 승인합니다.
- 개념 18개: 요약·`doc` URL·선수 관계·문제 태그가 모두 맞아 승인합니다.
- 오개념 36개: 정의·치료 위치가 맞고, 문제와의 연결도 승인합니다.
- `fix_bug`의 `maxEditDistance` 15개는 모두 모범 답안 토큰 거리 이상이라 정답 감점이 없습니다.

## 권장 사항과 남은 한계

승인을 막는 남은 문제는 없습니다. 다음은 후속으로 참고할 사항입니다.

- **프로그램 전체 문제의 체크 한계(참고).** `fix-double-shared`, `fix-struct-copy-arg`, `fix-accounts-methods`, `structs-review.fix-client-defaults` 등 출력만 확인하는 프로그램 문제는 출력을 직접 적어도 통과할 수 있습니다(G-005의 한계). `fix-trim-parts`의 source 체크는 버그 코드에도 두 호출이 있어 조각별 `TrimSpace`를 엄격히 구분하지 못하고, `implement-grow-all`의 source 체크는 `Grow` 메서드 호출을 요구하지 않습니다. 나중에 분석기 사실을 넓힐 때 보강하면 좋습니다.
- **`fix-client-defaults` 입력(참고).** 출력 체크가 `NewClient("", -1)` 한 사례이고 source 체크는 `if` 존재만 확인합니다. 나중에 `entry`가 있는 함수 문제로 바꾸면 더 단단해집니다.
- **문장 다듬기(권장).** `02-map-order` 레슨의 `append` 설명을 고친 뒤에도 바로 앞 예제 코드 주석 `// 고퍼 20, 민수 30, 지영 25 순서`와 본문 순서가 계속 일치합니다.

## 확인 결과

- 이번 검토에서 고친 콘텐츠 파일: 없음(검토자는 콘텐츠 파일을 수정하지 않았고, 이 검토 기록만 갱신했습니다).
- 자동 검증: 수정 후 `pnpm content:check` 오류 0·경고 0, `pnpm content:check:run --frozen` 예제 69/69·출력 예측 43/43·코드 작성 132/132·버그 줄 찾기 13/13·줄 순서 20/20 통과, `pnpm content:report` 모든 단원 기준 충족·기준 위반 0건.
- 검토자 실행 확인: 위 「실행·컴파일로 확인한 내용」 표의 코드를 `go1.27.3`으로 저장소 밖 임시 폴더에서 컴파일·실행했고, `fix_bug` 토큰 거리는 `packages/exercise-kit/src/types/fix-bug.ts`와 같은 토큰 규칙으로 계산했습니다. 수정 후에는 `fix-double-shared`의 `maxEditDistance`가 14로 올라가 모범 답안 거리 13을 포함합니다.
- 판정: **승인**. 1차 지적 9개를 모두 확인했고, 이번 범위의 문제 98개·개념 18개·오개념 36개·레슨 MDX 8개를 승인합니다. 남은 문제는 없습니다.
