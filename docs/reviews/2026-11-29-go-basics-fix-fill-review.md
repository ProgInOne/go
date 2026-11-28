# Go 기초 버그 고치기·빈칸 채우기 AI 교차 검토 기록 (2026-11-29)

예시 과정 `go-basics`의 시작하기 모듈에 새로 더한 문제 3개(버그 고치기 2개, 빈칸 채우기 1개)와, 이미 승인된 코드 작성 문제 2개에 더한 `source` 체크를 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.
검토 방법, 항목별 판단, 직접 고친 내용과 남은 한계를 적습니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2026-11-29
- 관련 문서: [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-003](/docs/decisions.md#g-003-go-코드-문제의-채점-세부--확정), [G-004](/docs/decisions.md#g-004-소스-구조-검사--확정), [G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정), [이전 검토 기록](/docs/reviews/2026-11-25-go-basics-code-review.md)

## 검토 범위와 방법

대상은 다음과 같습니다. 새 문제 3개는 `review.status: draft`, `draftedBy: ai:claude`였고, 코드 작성 2개는 이미 승인된 문제에 `source` 체크만 더한 변경이었습니다.

| 대상 | 파일 |
|---|---|
| `first-program.fix-missing-import` (새 문제) | `lessons/01-first-program/exercises/006-fix-missing-import.yaml` |
| `variables.fill-declare-assign` (새 문제) | `lessons/02-variables/exercises/006-fill-declare-assign.yaml` |
| `variables.fix-redeclare` (새 문제) | `lessons/02-variables/exercises/007-fix-redeclare.yaml` |
| `first-program.write-two-lines`의 `source` 체크 `compute` | `lessons/01-first-program/exercises/005-write-two-lines.yaml` |
| `variables.write-price`의 `source` 체크 `how` | `lessons/02-variables/exercises/005-write-price.yaml` |

검토 절차:

1. 초안 작성 대화를 보지 않고, `git diff develop -- content/`로 변경을 확인하고, 두 레슨의 `lesson.yaml`·`lesson.mdx`, 같은 레슨의 기존 문제, `content/misconceptions/go.yaml`, [콘텐츠 작성 가이드](/docs/guides/content-authoring.md)의 코드 작성·버그 고치기·빈칸 채우기 절과 `source` 체크 설명, [G-003](/docs/decisions.md#g-003-go-코드-문제의-채점-세부--확정)·[G-004](/docs/decisions.md#g-004-소스-구조-검사--확정)·[G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정), 이전 검토 기록을 읽었습니다. 채점 방식은 `packages/exercise-kit`의 `source.ts`(규칙 판정), `types/fix-bug.ts`(`goTokens`, `tokenEditDistance`), `types/fill-blank.ts`(`blankMatches`, `blankMisconception`)와 `packages/go-runner/analyzer/main.go`(소스 사실 추출)에서 확인했습니다.
1. 문제마다 할 일과 정답이 하나로 정해지는지, `bugDescription`이 증상만 말하는지, 힌트 3단계가 정답을 너무 일찍 주지 않는지, 해설이 실제 동작과 맞는지, 오개념 연결(`misconceptions`, `bugMisconception`, `misconceptionMap`), 난이도, 레슨 본문만으로 풀 수 있는지를 확인했습니다. `source` 체크는 이 레슨의 학습자가 쓸 법한 올바른 풀이를 모두 받아들이고, 이전 기록이 지적한 "결과를 그대로 적는" 풀이를 막는지, 지문에서 요구 사항을 알 수 있는지 봤습니다.
1. **학습자가 낼 법한 답(맞는 변형과 지름길)을 검토자가 직접 만들어** `go1.27.3 darwin/arm64`로 실행하고, 같은 코드를 `go run packages/go-runner/analyzer/main.go`에 넣어 `source` 규칙이 판정하는 사실을 확인했습니다. 초안 파일은 직접 실행하지 않고(콘텐츠 검사의 샌드박스 실행만), 저장소 밖 임시 폴더(`$TMPDIR`)에 모듈을 만들었습니다. 버그 고치기의 바꾼 토큰 수는 `goTokens`·`tokenEditDistance`로, 빈칸 답 비교는 `blankMatches`·`blankMisconception`으로 계산했습니다.
1. 수정 뒤 `pnpm content:check:run --frozen`, `pnpm content:build`, `pnpm check:links`를 실행했습니다(결과는 맨 아래).

### 실행으로 확인한 내용

`write-two-lines`(첫 줄 `fmt.Println("안녕, Go!")` 뒤 둘째 줄만 바꿈, 출력은 모두 `안녕, Go!` / `1 + 2 = 3`):

| 둘째 줄 | 분석기 사실(요약) | 초안 규칙 | 고친 규칙 |
|---|---|---|---|
| `fmt.Println("1 + 2 =", 1+2)` (모범 답안) | `+`, 문자열 `"1 + 2 ="`, 숫자 1·2 | 통과 | 통과 |
| `fmt.Println("1 + 2 =", 2+1)` | `+`, 숫자 2·1 | 통과 | 통과 |
| `sum := 1 + 2` 뒤 `fmt.Println("1 + 2 =", sum)` | `+` | 통과 | 통과 |
| `fmt.Println("1 + 2 =", (1 + 2))` | `+` | 통과 | 통과 |
| `fmt.Println("1", "+", "2", "=", 1+2)` | `+`, 문자열 `"1"`·`"+"`·`"2"`·`"="` | 통과 | 통과 |
| `fmt.Printf("1 + 2 = %d\n", 1+2)` | `+`, 문자열 `"1 + 2 = %d\n"` | 통과 | 통과 |
| `fmt.Println("1 + 2 = 3")` | `+` 없음, 문자열 `"1 + 2 = 3"` | 막음 | 막음 |
| `fmt.Println("1 + 2 = 3") // 1+2` | 주석은 세지 않음 | 막음 | 막음 |
| `fmt.Println("1 + 2 =", 3)` | 숫자 3 | 막음 | 막음 |
| `fmt.Println("1 + 2 =", "3")` | `+` 없음 | 막음 | 막음 |
| `fmt.Println("1 + 2 = " + "3")` | 문자열 잇기의 `+`, 문자열 `"3"` | **통과함** | 막음 |
| `fmt.Println("1 + 2 =" + " 3")` | 문자열 잇기의 `+`, 문자열 `" 3"` | **통과함** | 막음 |

`write-price`(출력은 모두 `가격: 1300`, 마지막 줄만 컴파일 오류):

| 풀이 | 분석기 사실(요약) | 판정 |
|---|---|---|
| `price := 1000` / `price = price + 300` / `fmt.Println("가격:", price)` (모범 답안) | `price :=`, `price =`, 숫자 1000·300 | 통과 |
| 둘째 줄 `price += 300` | `price +=` | 통과(`assign`은 `+=`도 셈) |
| 둘째 줄 `price = 300 + price` | `price =` | 통과 |
| 둘째 줄 `price = 1000 + 300` | `price =`, 숫자 1000·1000·300 | 통과(계산은 함, 남은 한계 1) |
| 둘째 줄 `price = 1300` | 숫자 1300 | 막음 |
| `price := 1000` 뒤 `fmt.Println("가격:", price+300)` | `price =` 없음 | 막음 |
| 변수 없이 `fmt.Println("가격:", 1300)` | `price :=` 없음 | 막음 |
| 계산은 하고 출력은 `fmt.Println("가격: 1300")` | 문자열에 `1300` | 막음 |
| `var price = 1000` / `price = price + 300` | `price :=` 없음 | 막음(지문이 `:=`를 요구) |
| `price := 1300` / `price = price` | 숫자 1300 | 막음 |
| `price := 1000` / `price = price` / `fmt.Println("가격:", price+300)` | `price :=`, `price =` | **통과함**(일부러 만든 우회, 남은 한계 1) |
| 둘째 줄 `price := price + 300` | — | `no new variables on left side of :=` |

`fix-missing-import`(버그 코드: `import` 없이 `fmt.Println("안녕")`):

| 답 | 결과 (go1.27.3) | 바꾼 토큰 | 판정 |
|---|---|---|---|
| 버그 코드 그대로 | `./main.go:4:2: undefined: fmt` | — | 실패. `bugDescription`과 같음 |
| `import "fmt"` 더함 (모범 답안) | `안녕` | 2 | 통과 |
| `import (` / `"fmt"` / `)` 더함 | `안녕` | 4 | 통과(기준 4 이내) |
| `fmt.Println` 대신 내장 `println("안녕")` | 표준 출력 비어 있음(내장 `println`은 표준 오류로 씀) | 3 | `stdout` 체크 실패 |

`fix-redeclare`(고친 뒤의 변수 이름 `level`, 버그 코드: `level := 1` 다음 `level := 2`):

| 답 | 결과 (go1.27.3) | 바꾼 토큰 | 판정 |
|---|---|---|---|
| 버그 코드 그대로 | `./main.go:7:8: no new variables on left side of :=` | — | 실패. `bugDescription`과 같음 |
| `level = 2` (모범 답안) | `2` | 1 | 통과 |
| `level++` | `2` | 2 | 통과 |
| `level += 1` | `2` | 3 | 통과(초안 기준 2에서는 0.8배, 기준 3으로 고침) |
| 첫 줄 `level := 1`을 지움 | `2` | 3 | `source` 체크 실패(`=`로 바꾸지 않음) |
| `level, other := 2, 0` | `2 0` | 6 | `stdout` 실패 |
| `{ level := 2 }`로 감쌈 | `declared and not used: level` | — | 컴파일 실패 |

`fill-declare-assign`(고친 뒤 `score := 70` / `score = score + 10`):

| 빈칸 | 답 | 판정 |
|---|---|---|
| declare | `:=`, ` := `, `：＝`(전각), `:=`+전각 공백 | 정답 |
| declare | `: =`, `=`, `==`, `var` | 오답(`: =`는 Go에서도 틀린 코드) |
| change | `=`, ` = `, `＝` | 정답 |
| change | `:=` | 오답, `go.mc.short-decl-reassigns` 보고 |
| change | `==`, `+=` | 오답(`+=`는 `score += score + 10`이 되어 뜻이 다름) |
| 프로그램 | 정답을 채움 → `점수: 80` / 둘째 칸 `:=` → `no new variables on left side of :=` / 첫 칸 `=` → `undefined: score` | 해설과 맞음 |

모범 답안 코드에 `gofmt -l`을 돌려 출력이 없음을 확인했습니다.

## 항목별 판단

| 항목 | 유형·난이도 | 판단 | 이유 |
|---|---|---|---|
| `first-program.fix-missing-import` | fix_bug(프로그램) · L2 | 승인 | 증상이 실제 오류 메시지와 같고 원인(빠진 import)은 말하지 않음. 레슨 Pitfall(`go.mc.println-without-import`)과 요약만으로 풀 수 있음. 힌트 1은 `fmt`가 패키지 이름임을, 2는 "파일 위쪽에 적을 것"을, 3은 위치와 할 일을 줘서 차례로 좁혀 감. 기준 4는 `import "fmt"`(2)와 괄호 묶음(4)을 모두 받음. 오류 메시지를 보고 코드를 직접 써야 해서 같은 내용의 L1 참·거짓 문제보다 한 단계 높게 둔 초안을 유지 |
| `variables.fill-declare-assign` | fill_blank(text) · L1 | 이름·숫자 수정 후 승인 | 빈칸마다 정답이 하나이고, 공백·전각 변형을 받음. `misconceptionMap`의 `:=`는 정답이 아님. 초안 템플릿이 레슨 실행 예제 `price`와 이름·숫자·출력 문구까지 같아 "기억해서 베끼기"가 되므로 `score`로 바꿈 |
| `variables.fix-redeclare` | fix_bug(프로그램) · L2 | 이름·기준 수정 후 승인 | 증상이 실제 오류 메시지와 같음. `source` 체크가 첫 줄을 지우는 우회를 막고, 설명이 사례 목록에 보여 요구를 알 수 있음. 초안의 버그 코드·모범 답안이 레슨 "= 로 값 바꾸기" 코드 블록(`count := 1` / `count = 2` / `fmt.Println(count)`)과 글자까지 같아 이름을 `level`로 바꿈 |
| `write-two-lines`의 `compute` | source 체크 | 규칙·지문·해설 수정 후 승인 유지 | 초안 규칙(`= 3`이 든 문자열 금지)은 문자열 잇기로 `+`를 만든 `"1 + 2 = " + "3"`을 통과시킴(위 표). 학습자가 쓸 법한 맞는 풀이에는 문자열 안에 `3`이 없으므로 `3`이 든 문자열 전체를 막음 |
| `write-price`의 `how` | source 체크 | 지문·해설 보강 후 승인 유지 | 규칙은 위 표의 맞는 풀이(`=`, `+=`, 순서 바꾼 덧셈)를 모두 받고, 이전 기록이 지적한 지름길(`price = 1300`, `fmt.Println("가격:", 1300)`, `"가격: 1300"`, 대입 없이 출력에서 더하기)을 모두 막음 |

## 고친 내용

- **`write-two-lines` 금지 규칙.** `{ stringLiteralContains: '= 3' }`을 `{ stringLiteralContains: '3' }`으로 바꿨습니다. `"1 + 2 = " + "3"`, `"1 + 2 =" + " 3"`처럼 문자열을 이어 `+` 요구를 채우고 결과를 적는 풀이가 통과했습니다. 모범 답안과 위 표의 맞는 변형 6개는 모두 그대로 통과합니다.
- **`write-two-lines`, `write-price` 지문.** 요구 사항이 체크 설명(사례 목록)에만 있지 않도록, 지문에 "`3`은 직접 적지 말고 `1+2`를 계산해서", "`1300`은 직접 적지 말고 위 순서대로 계산해서"를 넣었습니다.
- **`write-two-lines`, `write-price` 해설.** 결과를 직접 적으면 출력이 같아도 어느 사례를 통과하지 못하는지 한 문단씩 더했습니다.
- **`fill-declare-assign` 템플릿.** `price := 1000` / `price = price + 500` / `"가격:"`(레슨 예제와 같음)을 `score := 70` / `score = score + 10` / `"점수:"`로 바꾸고 지문·해설을 맞췄습니다.
- **`fix-redeclare` 변수 이름과 기준.** `count`를 `level`로 바꾸고(조사 `을`·`은`도 맞춤), `maxEditDistance`를 2에서 3으로 올렸습니다. `level += 1`도 값을 2로 바꾸는 올바른 고침인데 바꾼 토큰이 3이라 0.8배가 됐습니다. 기준을 올려도 첫 줄을 지우는 우회(3토큰)는 `source` 체크에서 실패하므로 정답이 되지 않습니다.
- 새 문제 3개에 `review.status: approved`, `reviewedBy: ai:reviewer`를 넣었습니다. `draftedBy: ai:claude`는 그대로 둡니다.
- **두 레슨의 `practice.targetCount`.** 승인 뒤 `pnpm content:check:run`이 "승인된 문제 6개 / 목표 5개", "7개 / 5개" 경고를 내서 `01-first-program`은 6, `02-variables`는 7로 맞췄습니다.
- [콘텐츠 작성 가이드](/docs/guides/content-authoring.md)의 "예시 과정" 문단의 수(문제 15개)와 이 기록의 링크를 고쳤습니다.

## 그대로 둔 판단

- **`bugDescription`에 컴파일러 메시지를 그대로 둔 것.** `undefined: fmt`, `no new variables on left side of :=`는 학습자가 실행하면 보는 증상이고, 고치는 방법은 말하지 않습니다. 메시지를 읽고 원인을 찾는 것이 두 레슨 Pitfall이 가르치는 내용이라 알맞습니다.
- **`fix-missing-import`에 `source` 체크가 없는 것.** `fmt`를 쓰지 않고 내장 `println`으로 바꾸면 표준 오류로 출력되어 `stdout` 체크에서 실패하므로, 따로 `import "fmt"`를 요구하지 않아도 됩니다.
- **`fix-redeclare`의 체크 설명 "`=`로 값을 바꿈".** `assign` 규칙은 `++`·`+=`도 받지만, 레슨이 가르치는 방법을 설명에 적는 것이 맞다고 봤습니다.
- **`fill-declare-assign` 첫 빈칸의 `=`에 오개념을 잇지 않은 것.** `score = 70`은 `undefined: score`가 되는데, 이를 뜻하는 오개념이 목록에 없습니다. 오답 기록이 쌓이면 더할지 정하면 됩니다.
- **`variables` 레슨 문제가 `:=`/`=` 구분에 몰린 것.** 연습 문제 7개 중 6개가 같은 오개념을 다룹니다. 레슨의 핵심 목표가 이 구분이고 유형(선택·예측·작성·고치기·빈칸)이 모두 달라 그대로 두지만, 과정을 늘릴 때 `declared and not used`를 직접 다루는 코드 문제를 더하길 권합니다.

## 남은 한계와 후속 제안

1. **`source` 체크는 무엇이 있는지만 봅니다.** `write-price`에서 `price = price`처럼 의미 없는 대입을 두고 출력에서 `price+300`을 더하거나, `price = 1000 + 300`처럼 지금 값을 쓰지 않는 풀이는 통과합니다. 일부러 만들지 않는 한 나오기 어려운 코드라 받아들입니다. "대입의 오른쪽에 같은 변수가 있음" 같은 규칙이 필요해지면 G-004 규칙을 넓혀야 합니다.
1. **렌더링과 앱 흐름은 확인하지 않았습니다.** 버그 고치기 화면의 증상 표시, 빈칸 입력칸, 사례 목록의 `source` 체크 설명과 실패 문구가 어떻게 보이는지는 앱에서 확인해야 합니다.
1. **`write-two-lines`의 `3` 금지는 이 문제의 출력에 맞춘 규칙입니다.** 기대 출력에 다른 `3`이 들어가도록 문제를 바꾸면 규칙도 다시 봐야 합니다.

## 최종 검사 결과

- `pnpm content:check:run --frozen`: 실행 검증(go1.27.3) 예제 3/3, 출력 예측 2/2, 코드 작성 5/5 통과, 오류 0개, 경고 0개
- `pnpm content:build`: 문제 15개 포함, 미검토 제외 0개
- `pnpm check:links`: 깨진 링크 0개
