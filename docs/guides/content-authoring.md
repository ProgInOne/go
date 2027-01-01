# 콘텐츠 작성 가이드

Go 과정의 콘텐츠를 쓰고 검사하고 `content.db`로 빌드하는 방법입니다.

파일 형식과 필드, 섹션 규칙, 문제 유형의 스펙은 세 저장소가 함께 쓰는 공통 스키마(`@proginone/content-schema`, `@proginone/exercise-core`)를 따릅니다. 자세한 작성 규칙과 예시는 [JavaScript 저장소의 콘텐츠 작성 가이드](https://github.com/ProgInOne/javascript/blob/develop/docs/guides/content-authoring.md)가 원천입니다. 이 문서에는 Go 저장소에서 다른 점만 적습니다.

## 지금 쓸 수 있는 것

레슨의 실행 예제는 학습자의 Go로 로컬 서버에서 실행합니다([G-002](/docs/decisions.md#g-002-go-코드-실행과-채점--확정)). 문제는 선택형 3종, 출력 예측(`predict_output`), 코드 작성(`implement_function`), 버그 고치기(`fix_bug`), 빈칸 채우기(`fill_blank`), 버그 줄 찾기(`find_bug_line`), 줄 순서 맞추기(`parsons`)를 씁니다([G-003](/docs/decisions.md#g-003-go-코드-문제의-채점-세부--확정), [G-004](/docs/decisions.md#g-004-소스-구조-검사--확정), [G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정), [G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정)).

| 항목 | 지금 | 이유 |
|---|---|---|
| 레슨 본문 | MDX. 읽기만 하는 코드는 ` ```go ` 펜스 코드 블록, 실행하는 코드는 `<RunnableExample>` | |
| 문제 유형 | `mcq_single`, `mcq_multi`, `true_false`, `predict_output`, `implement_function`, `fix_bug`, `fill_blank`, `find_bug_line`, `parsons` | `packages/exercise-kit`에 정의 |
| `usage` | `practice`, `check`(본문의 이해도 확인), `assessment`, `worked_example` | `try`와 `project`는 코드 채점이 필요함 |
| 단원 종류 | `lesson`, `assessment` | `project`는 코드 채점이 필요함 |
| 문제 템플릿(`templates/`) | 쓸 수 없음 | Go 템플릿 형식은 Go 전용 설계에서 정함 |
| 문제 수·유형 기준 | `content:check`가 Go 분량 규칙으로 검사, `content:report`가 표를 출력 | [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [Go 기초 커리큘럼](/docs/design/go-curriculum.md) |

MDX 컴포넌트는 `Section`, `RunnableExample`, `InlineExercise`, `Callout`, `CompareTable`/`Row`, `ConceptLink`, `Pitfall`/`Wrong`/`Actual`/`Right`, `Diagram`, `Figure`, `Reveal`, `Key`만 씁니다. JavaScript 저장소의 `TryIt`은 코드 채점이 필요하고, `ValueTrace`와 `MdnLink`는 JavaScript 전용이라 없습니다.

### 실행 예제

`<RunnableExample>`은 학습자가 "실행"을 눌러 로컬 서버에서 돌려 보는 Go 프로그램입니다.

````mdx
<RunnableExample id="sum" lang="go" predict>

```go
package main

import "fmt"

func main() {
	fmt.Println("합계:", 3+4)
}
```

</RunnableExample>
````

| 속성 | 설명 |
|---|---|
| `id` | 레슨 안에서 겹치지 않는 이름. 소문자, 숫자, 하이픈 |
| `lang` | `go`만 씀 |
| `predict` | 처음 실행하기 전에 출력을 예측해 적게 함 |
| `editable` | 학습자가 코드를 고쳐 다시 실행할 수 있음. 기본값은 켬이고, 끄려면 `editable={false}` |
| `expectError` | 컴파일 오류를 보여 주려는 예제. 실행 결과에 그 뜻을 알림 |

- 코드는 `package main`과 `func main()`이 있는 완전한 프로그램이어야 합니다. 표준 라이브러리만 쓸 수 있고, 파일·네트워크·프로세스 실행은 동작하지 않습니다.
- `time.Sleep`은 실제로 기다리지 않고 가상 시계를 앞으로 보냅니다. `time.Now()`는 2009-11-10 23:00:00 UTC에서 시작합니다.
- `pnpm content:check:run`이 모든 예제(검토 전 포함)를 실제 Go로 컴파일·실행합니다. 예제는 gofmt 형식이어야 하고, 오류 없이 끝나야 합니다. `expectError` 예제는 컴파일 오류가 나야 합니다. panic이나 0이 아닌 종료 코드로 끝나는 예제는 아직 쓸 수 없습니다.

섹션 종류는 JavaScript 저장소와 같습니다. 다만 `walkthrough` 섹션은 실행 결과가 아니라 예제를 한 줄씩 따라가는 해설로 씁니다. 화면 제목은 "단계별 해설"이고, 레슨 화면에서는 `examples`와 함께 "예제 따라가기" 단계로 묶입니다.

### 출력 예측 문제

`predict_output`은 프로그램이 무엇을 출력하는지 예측하는 문제입니다([G-003](/docs/decisions.md#g-003-go-코드-문제의-채점-세부--확정)).

```yaml
type: predict_output
spec:
  code: |
    package main

    import "fmt"

    func main() {
    	fmt.Println("합계:", 3+4)
    }
  answerKind: output          # 출력 전체를 적게 함. choice면 보기를 고르게 함
  # stdin: "고퍼\n"           # 프로그램이 읽을 표준 입력(선택)
  # choices:                  # answerKind: choice일 때
  #   - { id: a, text: '`합계: 7`' }
  #   - { id: b, text: 컴파일 오류가 난다, outcome: compile-error }   # 또는 outcome: panic
  misconceptionByAnswer:      # 흔한 오답(출력 텍스트, choice면 보기 ID) → 오개념
    '합계: 3+4': go.mc.expr-printed-as-text
```

- `code`는 `package main`과 `func main()`이 있는 완전한 프로그램이고, gofmt 형식이어야 합니다.
- 정답(`spec.expected`)은 쓰지 않습니다. `pnpm content:check:run`이 실제로 실행해 `content/.generated/predict-expected.json`에 기록하고, `check`와 `build`가 그 값을 씁니다. 코드를 고치면 다시 실행해 이 파일도 함께 커밋합니다. 승인된 문제에 최신 기대값이 없으면 오류입니다.
- 실행할 때마다 결과가 같아야 합니다. 맵을 순회하며 출력하거나 난수를 출력하는 코드는 쓸 수 없습니다.
- `output` 문제의 프로그램은 정상으로 끝나야 합니다. 컴파일 오류나 panic을 묻고 싶으면 `choice`로 쓰고, 그 결과를 뜻하는 보기에 `outcome`을 붙입니다. `choice`에서는 실제 결과와 맞는 보기가 정확히 하나여야 합니다.
- 보기 텍스트는 Markdown 인라인입니다. 출력은 백틱으로 감쌉니다.

### 코드 작성 문제

`implement_function`은 학습자가 Go 코드를 쓰고, 서버가 실행해 사례마다 채점하는 문제입니다.

```yaml
type: implement_function
spec:
  entry: Add                  # 이 함수를 완성하게 함. 없으면 프로그램 전체를 쓰게 함
  starter: |                  # 에디터의 시작 코드
    package main

    func Add(a, b int) int {
    	return 0
    }
  solution: |                 # 모범 답안(학습자에게 보내지 않음)
    package main

    func Add(a, b int) int {
    	return a + b
    }
  checks:
    - { id: small, kind: call, args: ['3', '4'], want: ['7'] }
    - { id: big, kind: call, args: ['1000', '2000'], want: ['3000'], hidden: true }
```

- `entry`가 있으면 `call` 체크만 씁니다. `args`와 `want`는 한 줄짜리 Go 식입니다. 반환값이 여럿이면 `want`도 여럿이고, `error` 결과는 보통 `nil`이나 `errors.New("…")`입니다. 기대값은 함수의 반환 타입으로 맞춰 비교하므로 타입을 적지 않아도 됩니다. 식에서 `errors`, `math`, `strings`, `strconv`, `time`, `unicode` 패키지를 쓸 수 있습니다.
- `entry`가 있는 문제의 `starter`와 `solution`에는 `main` 함수를 두지 않습니다. 학습자가 `main`을 쓰면 "함수만 작성해요"라고 알려 줍니다.
- `entry`가 없으면 `stdout` 체크만 씁니다. `text`는 기대 출력이고 `match`는 `exact`(기본, 줄 끝 공백과 끝 빈 줄 무시)나 `contains`입니다. `stdin`으로 표준 입력을 줄 수 있습니다(서로 다른 입력은 10개까지).
- `hidden: true` 사례는 학습자에게 이름("숨겨진 사례 N")만 보이고, 실패해도 입력과 기대값을 보여 주지 않습니다. 보이는 사례를 하나 이상 둡니다.
- `pnpm content:check:run`이 `starter`와 `solution`이 gofmt 형식인지, `solution`이 모든 사례를 통과하는지, `starter`가 적어도 하나를 통과하지 못하는지 서버와 같은 방법으로 채점해 확인합니다.
- `source` 체크로 코드를 어떻게 썼는지 확인할 수 있습니다([G-004](/docs/decisions.md#g-004-소스-구조-검사--확정)). 출력만 맞히는 풀이(답을 문자열로 그대로 적기 등)를 막을 때 씁니다.

  ```yaml
  - id: how
    kind: source
    description: '`:=`로 만든 뒤 `=`로 값을 바꿈'   # 학습자에게 보이는 요구 사항
    require: [{ shortVarDecl: price }, { assign: price }]
    forbid: [{ stringLiteralContains: '1300' }, { numberLiteral: '1300' }]
  ```

  규칙: `shortVarDecl`·`varDecl`·`constDecl`(이름), `assign`(이름, `=`·`+=`·`++` 모두), `call`(`fmt.Println`처럼 패키지 포함), `funcDecl`, `import`(경로), `for`·`range`·`if`·`switch`(`true`), `binaryOp`(`+`, `==` 등), `stringLiteral`(같은 문자열), `stringLiteralContains`, `numberLiteral`. 주석과 문자열 안의 글자는 코드로 세지 않습니다.
- `compile` 체크는 컴파일되면 통과합니다(`entry`가 있으면 사례 하네스와 함께 컴파일). `exit` 체크는 프로그램 문제에서 종료 코드(`code`, 기본 0)나 panic(`panics: true`)을 확인하고, `stdin`을 줄 수 있습니다([G-005](/docs/decisions.md#g-005-버그-고치기빈칸-채우기와-compileexit-체크--확정)).
- 컴파일 오류, panic, 시간 초과(5초)는 그 사례의 실패로 채점합니다.

### 버그 고치기 문제

`fix_bug`는 버그가 있는 코드와 그 증상을 주고 고치게 하는 문제입니다. 체크는 코드 작성 문제와 같습니다.

```yaml
type: fix_bug
spec:
  entry: Sum
  bugDescription: 1부터 n까지 더해야 하는데 결과가 n만큼 작게 나와요.   # 증상만, 원인은 쓰지 않음
  buggy: |
    package main

    func Sum(n int) int {
    	total := 0
    	for i := 1; i < n; i++ {
    		total += i
    	}
    	return total
    }
  solution: |                 # i <= n 으로 고친 코드
    ...
  checks:
    - { id: three, kind: call, args: ['3'], want: ['6'] }
  maxEditDistance: 4          # 선택: 바꾼 토큰이 이보다 많으면 점수 0.8배(정답은 유지)
  bugMisconception: go.mc.off-by-one   # 선택: 아직 틀리면 보고할 오개념
```

- `buggy`는 컴파일되지 않는 코드여도 됩니다(컴파일 오류 고치기에는 `compile` 체크를 씁니다).
- `pnpm content:check:run`이 `buggy`가 적어도 하나의 체크를 통과하지 못하는지, `solution`이 모두 통과하는지, `solution`이 gofmt 형식인지 확인합니다.

### 빈칸 채우기 문제

`fill_blank`는 Go 코드의 `{{blank:id}}` 자리를 채우는 문제입니다. 자리표시와 답 비교 규칙은 JavaScript 저장소와 같습니다.

```yaml
type: fill_blank
spec:
  mode: text                  # text: 빈칸마다 문자열 비교. code: 채운 코드를 체크로 실행
  template: |
    price {{blank:op}} 1000
    price = price + 300
  blanks:
    - id: op
      accept: [':=']          # 정답(앞뒤 공백 무시). acceptRegex도 쓸 수 있음
      width: 3                # 입력칸 너비(글자 수)
      misconceptionMap: { '=': go.mc.short-decl-reassigns }
```

- 빈칸마다 자리표시가 정확히 한 번 나와야 합니다.
- `code` 형식은 `entry`와 `checks`(코드 작성 문제와 같은 체크)를 쓰고, 채운 코드를 실행해 채점하므로 `b + a`처럼 뜻이 같은 답도 통과합니다. 이때 빈칸마다 `accept`의 첫 값을 기준 답으로 두고, `pnpm content:check:run`이 기준 답을 채운 코드가 모든 체크를 통과하는지와 gofmt 형식인지 확인합니다.

### 버그 줄 찾기 문제

`find_bug_line`은 실행은 되지만 잘못 동작하는 프로그램과 증상을 주고, 원인이 되는 줄을 고르게 하는 문제입니다([G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정)). 학습자 화면에서는 코드를 실행하지 않습니다(panic 추적 정보에 줄 번호가 나오기 때문).

```yaml
type: find_bug_line
spec:
  symptom: 1부터 3까지 더하면 6이어야 하는데 3이 나와요.   # 증상만, 줄은 쓰지 않음
  code: |
    package main

    import "fmt"

    func main() {
    	sum := 0
    	for i := 1; i < 3; i++ {
    		sum += i
    	}
    	fmt.Println(sum)
    }
  bugLines: [7]               # 정답 줄(1부터)
  acceptLines: []             # 선택: 함께 정답으로 받을 줄
  symptomCheck: { stdout: ['3'] }   # 버그 코드가 실제로 하는 일(검증용, 학습자에게 안 보임)
  fixedCode: |                # i <= 3 으로 고친 코드
    ...
  causeOptions:               # 선택: 줄을 고른 뒤 원인도 고르기(정답 하나)
    - { id: bound, text: 반복 조건이 3을 빼먹어요., correct: true }
    - { id: init, text: '`sum`을 0으로 시작해서요.', misconception: go-basics.mc.zero-value }
```

- `symptomCheck`는 셋 중 하나입니다: `stdout`(정상 종료하며 출력하는 줄 전체), `panic`(panic 메시지에 들어가는 글자), `exit`(0이 아닌 종료 코드). 컴파일 오류는 메시지가 줄을 알려 주므로 쓰지 않습니다. 컴파일 오류는 버그 고치기 문제로 내세요.
- `pnpm content:check:run`이 `code`와 `fixedCode`가 gofmt 형식인지, `code`가 `symptomCheck`대로 동작하는지, `fixedCode`가 증상 없이 정상 종료하는지 확인합니다. `stdin`을 주면 두 프로그램 모두 그 입력으로 실행합니다.
- `fixedCode`가 `bugLines`·`acceptLines` 밖의 줄을 고치면 경고합니다.
- 원인 보기를 쓰면 줄만 맞고 원인이 틀린 답은 0.5점입니다.

### 줄 순서 맞추기 문제

`parsons`는 섞인 코드 줄을 순서대로 놓는 문제입니다([G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정)). 들여쓰기는 채점하지 않고, 화면과 실행할 코드는 중괄호 깊이로 들여씁니다(`{`·`(`로 끝나는 줄 다음은 한 단계 안으로, `}`·`)`로 시작하는 줄은 한 단계 밖으로, `case`·`default` 줄은 gofmt처럼 한 단계 밖으로).

```yaml
type: parsons
spec:
  lines:                      # 정답 순서(한 줄씩, 들여쓰기 없이)
    - { id: l1, code: 'func main() {' }
    - { id: l2, code: 'price := 1000' }
    - { id: l3, code: 'price = price + 300' }
    - { id: l4, code: 'fmt.Println(price)' }
    - { id: l5, code: '}' }
  distractors:                # 선택: 어디에도 속하지 않는 줄
    - { id: d1, code: 'price := price + 300', replaces: l3, misconception: go-basics.mc.short-decl-reassigns }
  alternatives: []            # 선택: 함께 정답으로 받을 다른 순서(줄 ID를 모두 한 번씩)
```

- `checks`가 없으면 순서로 채점합니다. 같은 코드의 줄(`}` 등)은 서로 바꿔도 같습니다. 줄 순서가 맞는 만큼 부분 점수를 주고, 맞는 줄에만 표시합니다.
- `checks`(코드 작성 문제와 같은 체크, 선택 `entry`)를 쓰면 조립한 프로그램을 서버가 실행해 채점하므로, 동작이 같으면 어떤 순서든 정답입니다. 이때 줄은 `package main`부터 프로그램 전체여야 합니다.
- `pnpm content:check:run`이 확인합니다: `checks`가 있으면 정답 순서와 `alternatives`가 모든 체크를 통과하고, `replaces`를 적은 방해 줄을 그 자리에 넣으면 체크에 실패하는지. `checks`가 없어도 첫 줄이 `package`이면 정답 순서의 코드가 컴파일되는지.

## 디렉터리 구조

```text
content/
├── pack.yaml                   # 콘텐츠 팩: 트랙과 과정 순서
├── concepts/go.yaml            # 개념 목록(모듈 1). 모듈이 늘면 go-02-values.yaml처럼 모듈별 파일에 나눠 씀
├── misconceptions/go.yaml      # 오개념 목록(모듈 1), 모듈별 파일로 나눔
└── courses/go-basics/
    ├── course.yaml             # language: go
    └── modules/01-start/
        ├── module.yaml
        └── lessons/01-first-program/
            ├── lesson.yaml
            ├── lesson.mdx
            └── exercises/*.yaml
```

- 과정의 `language`는 `go`만 쓸 수 있습니다.
- 개념의 참고 문서는 `doc`에 `https://go.dev/` 또는 `https://pkg.go.dev/` 주소로 적습니다. 빌드하면 `concepts.doc_url`에 들어갑니다.
- 문제 검토 규칙은 JavaScript 저장소와 같습니다([JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md)). 사람이나 독립된 AI 검토자가 승인한 문제(`review.status: approved`)만 배포용 `content.db`에 들어갑니다.

## 검사와 빌드

```shell
pnpm content:check       # 스키마, 참조 무결성, 문제 스펙, 섹션 규칙 검사
pnpm content:check:run   # 위 검사 + 레슨 실행 예제, 출력 예측, 코드 작성 문제를 실제 Go로 실행(Go 1.22 이상 필요)
                         # 출력 예측의 기대값 파일을 갱신. --frozen이면 갱신 대신 실패(CI)
pnpm content:report      # 단원별 문제 수·유형 구성비·난이도 분포와 기준 위반 (--markdown으로 표)
pnpm content:build       # 승인된 문제만 content/dist/content.db로 빌드하고 공개 slug 목록 갱신
pnpm content:build:dev   # 개발용: 검토 전(draft) 문제도 포함
```

CI는 `pnpm content:check`와 `.go-version`의 Go로 `pnpm content:check:run`을 실행합니다. MDX와 `content/`는 Prettier 대상이 아닙니다.

## 예시 과정

`content/courses/go-basics`는 공개한 Go 기초 과정입니다. 모듈 10개, 레슨 30개, 모듈 평가 5개, 실행 예제 87개, 개념 84개, 문제 541개(연습 418개, 이해도 확인 30개, 모듈 평가 93개)로 이루어져 있고, 모든 단원이 Go 분량 기준을 만족해요. 모든 문제는 독립 AI 검토자가 승인했습니다(검토 기록: [처음 6개](/docs/reviews/2026-11-23-go-basics-start-review.md), [난이도 3 문제 2개](/docs/reviews/2026-11-24-go-basics-level3-review.md), [실행 예제와 코드 문제 4개](/docs/reviews/2026-11-25-go-basics-code-review.md), [버그 고치기·빈칸 채우기 3개와 소스 검사](/docs/reviews/2026-11-29-go-basics-fix-fill-review.md), [버그 줄 찾기·줄 순서 맞추기 3개](/docs/reviews/2026-11-29-go-basics-find-order-review.md), [오개념 추가](/docs/reviews/2026-11-30-go-basics-variables-misconceptions-review.md), [모듈 1~3](/docs/reviews/2026-12-23-values-control-review.md), [모듈 4~6](/docs/reviews/2026-12-23-loops-functions-slices-review.md), [모듈 7~8](/docs/reviews/2026-12-23-maps-strings-structs-review.md), [모듈 9~10](/docs/reviews/2026-12-23-interfaces-concurrency-review.md), [연습 문제 증량 모듈 1~6](/docs/reviews/2027-01-01-practice-expand-1-6-review.md), [모듈 7~10](/docs/reviews/2027-01-01-practice-expand-7-10-review.md)). 그래서 `pnpm content:build`에 승인된 문제 541개가 모두 들어갑니다.

연습 세트는 난이도 구간(준비 1~2, 중심 2~3, 도전 3~4)에서 문제를 고르므로, 레슨마다 난이도 3 이상 연습 문제를 하나 이상 둡니다. `importance: core` 레슨은 난이도 3 이상 문제를 처음 시도에 하나 이상 맞혀야 통과하므로 반드시 필요합니다.
