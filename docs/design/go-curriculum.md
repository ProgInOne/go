# Go 기초 커리큘럼

Go 학습 앱의 첫 과정 `go-basics`(Go 기초)의 범위, 단원 구성, 문제 기준, 검증·승인 절차입니다.
결정은 [G-007](/docs/decisions.md#g-007-go-기초-커리큘럼과-콘텐츠-기준--확정), [G-008](/docs/decisions.md#g-008-go-기초-연습-문제-증량--확정)입니다.
형식과 유형 스펙은 [콘텐츠 작성 가이드](/docs/guides/content-authoring.md)를 따릅니다.

## 범위

- 과정: `go-basics`, 제목 "Go 기초", `language: go`, `level: basic`, `depth: full`, 완성 시 `status: published`.
- 모듈 10개, 레슨 30개, 모듈 평가 5개(모듈 2·4·6·8·10), 주 개념 약 80~90개, 문제 541개(연습 418개, 이해도 확인 30개, 모듈 평가 93개).
- 아직 Go에 맞는 형식이 없는 템플릿(`templates/`), 프로젝트 단원(`kind: project`),
  직접 써 보기(`usage: try`, `<TryIt>`)는 쓰지 않습니다. 레슨 본문의 이해도 확인은
  `usage: check`와 `<InlineExercise>`로 씁니다.
- `worked_example`은 어려운 개념(포인터·인터페이스·오류·채널)에 단계 0·1·2를 갖춘 풀이 예제로
  넣을 수 있습니다.

## 모듈과 레슨

| # | 모듈 | 레슨(단원 ID 마지막 조각) | 평가 |
|---|---|---|---|
| 1 | `go-basics.start` 시작하기 | `first-program` 첫 Go 프로그램, `variables` 변수 선언 (기존) | — |
| 2 | `go-basics.values` 값과 연산 | `types` 자료형, `conversion` 상수와 형 변환, `fmt` 연산자와 fmt 출력 | `values-review` |
| 3 | `go-basics.control` 조건과 분기 | `if` 조건문, `switch` switch 문, `logic` 논리 연산과 조건 조합 | — |
| 4 | `go-basics.loops` 반복문 | `for` for 문, `range` range 순회, `flow` break·continue와 중첩 반복 | `loops-review` |
| 5 | `go-basics.functions` 함수 | `functions` 함수 선언과 호출, `results` 여러 반환값, `closures` 클로저와 defer | — |
| 6 | `go-basics.slices` 배열과 슬라이스 | `arrays` 배열, `slices` 슬라이스 기초, `slice-ops` 자르기·복사·2차원 | `slices-review` |
| 7 | `go-basics.maps-strings` 맵과 문자열 | `maps` 맵, `map-order` 맵 순회와 정렬, `strings` 문자열과 rune·byte | — |
| 8 | `go-basics.structs` 포인터와 구조체 | `pointers` 포인터 기초, `structs` 구조체, `methods` 메서드와 수신자, `embedding` 임베딩과 생성자 | `structs-review` |
| 9 | `go-basics.interfaces` 인터페이스와 오류 | `interfaces` 인터페이스, `errors` error 값, `wrapping` 오류 감싸기와 사용자 정의 오류 | — |
| 10 | `go-basics.concurrency` 동시성 | `goroutines` 고루틴과 WaitGroup, `channels` 채널, `select` select와 뮤텍스 | `concurrency-review` |

- 단원 ID는 `<모듈 ID>.<레슨 조각>`(예: `go-basics.values.types`), 평가 단원은
  `<모듈 ID>.<모듈 조각>-review`(예: `go-basics.values.values-review`)입니다.
- 레슨 순서 안에서 앞 레슨의 개념을 전제로 다음 레슨을 씁니다. 모듈 사이의 선수 개념은
  개념의 `prerequisites`에 직접 필요한 것만 적습니다.

## 모듈별 개념 영역

| 모듈 | 주 개념 영역 |
|---|---|
| 2 값과 연산 | 기본 자료형(`int`, `float64`, `string`, `bool`), 제로 값, `const`와 타입 있는 상수, 명시적 형 변환(`int()`·`float64()`·`string()`), 연산자 우선순위와 정수 나눗셈, `fmt.Print`·`Println`·`Printf`·`Sprintf`와 서식 동사(`%d`·`%s`·`%v`·`%q`·`%f`·`%t`) |
| 3 조건과 분기 | `if`/`else if`/`else`, `if` 초기화 문, `switch`(식·태그 없는 switch·여러 값), `switch`의 `fallthrough`, `&&`·`||`·`!`와 단락 평가 |
| 4 반복문 | `for`의 세 형태(조건만·초기화/조건/증가·무한 반복), `range`(슬라이스·문자열·맵의 인덱스/키와 값), `break`·`continue`, 레이블과 중첩 반복 |
| 5 함수 | 함수 선언·매개변수·반환값, 여러 반환값과 `_`, 이름 있는 결과, 가변 인자(`...int`), 익명 함수·클로저, `defer`와 실행 순서 |
| 6 배열과 슬라이스 | 배열의 고정 길이와 값 복사, 슬라이스 리터럴·`make`·`append`·`len`/`cap`, 자르기와 공유, `copy`, 2차원 슬라이스 |
| 7 맵과 문자열 | `map` 리터럴·`make`, `v, ok := m[k]`, `delete`, 맵 순회와 정렬(`sort.Strings`·`sort.Ints`), 문자열 길이(`len`은 바이트)·`rune`·`byte`, `utf8.RuneCountInString`, `strings` 패키지, `strconv` |
| 8 포인터와 구조체 | `&`·`*`·`nil` 포인터, 구조체 정의·리터럴·제로 값, 값 수신자와 포인터 수신자, 메서드 집합과 주소 가능 값, 구조체 임베딩(승격된 필드·메서드), 생성자 함수(`NewXxx`) |
| 9 인터페이스와 오류 | 인터페이스 정의와 암묵적 구현, 빈 인터페이스(`any`), 타입 단언·타입 switch, `error` 인터페이스, `errors.New`·`fmt.Errorf`·`%w`, `errors.Is`·`errors.As`, 사용자 정의 오류 타입 |
| 10 동시성 | 고루틴과 `sync.WaitGroup`, 비버퍼·버퍼 채널, `close`와 `range` 채널, `select`와 `time.After`, `sync.Mutex`와 데이터 경쟁 |

- 각 레슨은 주 개념 2~4개를 `concepts.primary`로 두고, 필요하면 보조 개념(secondary)을
  씁니다. 개념마다 공식 문서 `doc`(go.dev 또는 pkg.go.dev)와 요약, 흔한 오해
  (`misconceptions`)를 씁니다.
- 오개념은 `content/misconceptions/`에 두고 `remediation.lessonSection`으로 그 레슨의
  `#pitfalls` 절을 가리킵니다.

## 문제 수·유형·난이도 기준

content-cli의 Go 분량 규칙(`tools/content-cli/src/quantity.ts`)으로 검사합니다.

| 항목 | 기준 |
|---|---|
| 단원 연습 문제 수 (`core` / `standard` / `minor`) | 12~20 / 7~14 / 5~10 (승인된 연습 문제, `check`·`try`·평가·풀이 예제 제외) |
| 주 개념당 최소 문제 수 (`core` / `standard` / `minor`) | 5 / 3 / 2 |
| 유형 구성비(±10%p) | 개념 확인 30%, 코드 이해 30%, 디버깅 15%, 구현 15%, 응용 10% |
| 유형 다양성 | 한 단원에 4종 이상, 한 유형이 50% 이하 (`depth: core` 예외 없음) |
| 단원 평가 | 한 번에 10~20문항(권장). 모듈 2 평가는 모듈 2, 모듈 4 평가는 모듈 3~4, 모듈 6 평가는 모듈 5~6, 모듈 8 평가는 모듈 7~8, 모듈 10 평가는 모듈 9~10이 소개한 주 개념을 모두 다룸(모듈 4·6·8·10 평가의 `concepts.reviewed`에 앞 모듈 개념도 넣음) |
| 난이도 | L1 20%, L2 35%, L3 30%, L4 15% 안팎. 모든 레슨에 L3 이상 문제 1개 이상(특히 `importance: core` 레슨은 첫 시도 정답 1개 필요) |

- 분류: 선택형 3종 → 개념 확인(`concept`), `predict_output`·`fill_blank`·`parsons`·`find_bug_line` → 코드 이해(`code`),
  `fix_bug` → 디버깅(`debug`), `implement_function` → 구현(`implement`). 디버깅·구현 문제의
  난이도가 4 이상이면 응용(`apply`)으로 셉니다.
- 레슨마다 연습 문제 14개를 기본으로 합니다(첫 프로그램 레슨은 12개): 개념 확인 4개(선택형),
  코드 이해 4개(`predict_output`·`fill_blank`·`parsons`·`find_bug_line`), L2~3 디버깅 1개
  (`fix_bug`), L2~3 구현 1개(`implement_function`), 응용 2개(`fix_bug`·`implement_function` L4).
  그러면 구성비(개념 28.6%·코드 28.6%·디버깅 14.3%·구현 14.3%·응용 14.3%)가 기준 안에 듭니다.
  처음 10개 구성(개념 3·코드 3·디버깅 1·구현 1·응용 2)에 개념 확인·코드 이해·L2~3 디버깅·
  L2~3 구현을 1개씩 더한 것입니다(G-008). 주 개념이 여러 개면 연습 문제의 주 개념을 고르게
  나눠 개념마다 최소 3개를 채웁니다(예: 3개 개념이면 5·5·4, 2개 개념이면 7·7).
- 모든 레슨은 본문의 이해도 확인 문제(`usage: check`, 보통 1개)와 함께, 연습 세트에 쓸
  승인 문제를 `practice.targetCount`개 둡니다(기준 범위 안).
- 모듈 평가는 10~12문항으로 위 묶음의 주 개념을 모두 다룹니다.
- 레슨마다 실행 예제(`<RunnableExample>`) 1~3개를 둡니다. 예제는 gofmt 형식이고, 오류 없이
  끝나며 출력이 결정적이어야 합니다. 컴파일 오류를 보여 주려면 `expectError`를 붙입니다.
- 실행 검증이 필요한 문제(`predict_output`, 코드 유형)는 `pnpm content:check:run`이 실제 Go로
  확인합니다. `predict_output`은 실제 실행으로 기대값을 계산해 `.generated/predict-expected.json`에
  기록합니다.

## 작성·검증·승인 절차

1. 작성: 레슨(`lesson.yaml`, `lesson.mdx`), 문제(`exercises/*.yaml`), 개념·오개념을 씁니다.
   문제의 `review`는 `status: draft`, `draftedBy: ai:claude`로 시작합니다.
2. 자동 검사: `pnpm content:check`, `pnpm content:check:run`, `pnpm content:report`로 스키마,
   예제·코드 문제 실행 검증, 분량 기준을 확인합니다.
3. 독립 검토: 작성 맥락을 공유하지 않은 별도 AI 검토자가 다음을 확인합니다(JS D-027).
   - 문제 문장·보기·힌트·해설이 정확하고 모호하지 않은지, 정답이 하나로 정해지는지
   - 개념·난이도·유형이 레슨 목표와 기준에 맞는지, 오개념 연결이 타당한지
   - 실행 예제와 코드 문제의 모범 답안·체크가 서로 맞는지
   검토 결과는 `docs/reviews/<날짜>-<모듈>-review.md`에 적고, 승인한 문제는
   `status: approved`, `reviewedBy: ai:reviewer`로 바꿉니다.
4. 빌드: `pnpm content:build`로 `content/dist/content.db`와 공개 slug 목록을 갱신합니다.
5. 분량 규칙 수준: 콘텐츠를 작성하는 동안 Go 분량 규칙은 `warning`으로 두어 증분 PR이
   통과하게 하고, 과정을 다 채운 마지막 PR에서 `unit-count`·`concept-min`·`type-mix`·
   `type-diversity`·`assessment-coverage`를 `error`로 올렸습니다(기준 위반이 빌드를 막음).

## 작업 순서

1. 설계와 도구: 이 문서, G-007, Go 분량 규칙·`content:report` (PR 1)
2. 모듈 1~3 콘텐츠와 검토 (PR 2)
3. 모듈 4~6 콘텐츠와 검토 (PR 3)
4. 모듈 7~8 콘텐츠와 검토 (PR 4)
5. 모듈 9~10 콘텐츠와 검토 (PR 5)
6. 과정 공개: `status: published`, 분량 규칙 `error`, 콘텐츠 작성 가이드·README 갱신 (PR 6)
7. 연습 문제 증량: 레슨마다 4개 추가(첫 레슨 12개, 나머지 14개), 총 541개, 모듈 1~6·7~10 두 PR (G-008)
