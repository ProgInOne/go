# Go 기초 변수 단원 오개념 추가 AI 교차 검토 기록 (2026-11-30)

예시 과정 `go-basics`의 변수 단원에 오개념 3개를 더하고, 연결할 오개념이 없던 오답 보기에 이어 붙인 변경을 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2026-11-30
- 관련 문서: [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [이전 검토 기록](/docs/reviews/2026-11-29-go-basics-find-order-review.md)

## 검토 범위와 방법

| 대상 | 변경 |
|---|---|
| `content/misconceptions/go.yaml` | 새 오개념 `go.mc.copy-stays-linked`, `go.mc.assign-cannot-change`, `go.mc.assign-declares` |
| `content/concepts/go.yaml` | `go.vars.short-declaration`의 오개념 목록에 세 개를 더함 |
| `lessons/02-variables/lesson.mdx` | 흔한 실수 절에 세 오개념의 `Pitfall` |
| `variables.mcq-trace-copy` | 보기 `8 16` → `go.mc.copy-stays-linked` |
| `variables.find-copied-value` | 원인 보기 `assign-fails` → `go.mc.assign-cannot-change`, `new-variable` → `go.mc.assign-declares` |

1. 작성 대화를 보지 않고 변경 diff, 레슨 전체와 같은 단원의 문제, 기존 오개념, 작성 가이드, 이전 검토 기록을 읽었습니다.
1. 오개념의 사실, 그 믿음을 가진 학습자가 연결한 오답을 실제로 고르는지, 흔한 실수 블록이 원리 절·기존 블록과 겹치거나 모순되지 않는지, 한국어를 봤습니다.
1. 저장소 밖 임시 폴더에서 `go1.27.3`으로 확인했습니다: 선언 없이 `x = 2` → `undefined: x`, 값 복사(`10 5`, 문자열 `bye hi`), 슬라이스·맵에서 안쪽 바꾸기와 새 값 넣기의 차이, `mcq-trace-copy` 출력 `8 10`, `find-copied-value` 증상 `1000`.

## 1차 판단과 고친 내용

수정 필요였습니다. Go 사실 오류는 없고, 세 연결 모두 맞았습니다.

| 대상 | 지적 | 고친 내용 |
|---|---|---|
| `copy-stays-linked` reality | "슬라이스·맵은 안쪽을 함께 쓴다"는 괄호가 `a = …`에도 `b`가 바뀐다고 읽힘 | `=`로 새 값을 넣을 때는 어떤 자료형이든 그대로이고, `a[0] = 9`처럼 안쪽을 바꿀 때만 보인다고 고침 |
| `assign-declares` reality | 오류 문구가 다른 항목처럼 정확하지 않음 | `undefined: x` |
| `assign-cannot-change` Pitfall | 원리 절과 `short-decl-reassigns`의 Right를 되풀이함. 두 `=` 블록을 합치자는 제안 | 합치지 않음: `content:check`가 주 개념의 오개념마다 블록을 요구함. 대신 `count = count + 1`(지금 값으로 새 값 만들기)과 줄마다 값을 적는 방법으로 바꿔 겹침을 없앰 |
| `copy-stays-linked` Pitfall | Wrong에 없는 `a = 10`이 나옴, Right의 "넣어요"가 `:=`·`=` 중 무엇인지 애매함 | `a = 10`을 빼고, Right를 "`b := a`로 만들어요(이미 있는 `b`라면 `b = a`)"로 |
| 오개념 ID | `assign-copies-link`가 "대입이 연결을 복사한다"로 읽힘 | `go.mc.copy-stays-linked` |

## 2차 판단

승인. 바뀐 문장의 사실과 YAML, ID 변경이 남김없이 반영됐는지, 새 `Pitfall`이 원리 절·기존 블록과 겹치지 않는지 다시 확인했습니다. 선택 사항이던 "적어 두어요" → "적어 둬요"도 반영했습니다.

## 남은 한계

- [이전 검토 기록](/docs/reviews/2026-11-29-go-basics-find-order-review.md)의 남은 한계 1번(find-copied-value의 틀린 원인 보기에 연결할 오개념 없음)은 이번에 해결됐습니다.
- 값 복사는 레슨 원리 절이 아니라 흔한 실수 절과 문제 해설에서 다룹니다. 원리 절에 `b := a` 예를 넣을지는 단원을 다시 손볼 때 정합니다.
