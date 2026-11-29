# Go 기초 버그 줄 찾기·줄 순서 맞추기 AI 교차 검토 기록 (2026-11-29)

예시 과정 `go-basics`의 시작하기 모듈에 새로 더한 문제 3개(줄 순서 맞추기 2개, 버그 줄 찾기 1개)를 독립 AI 검토자(`ai:reviewer`)가 검토한 기록입니다.

- 상태: 완료
- 검토: 독립 AI 검토자 (`ai:reviewer`, [JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))
- 검토일: 2026-11-29
- 관련 문서: [콘텐츠 작성 가이드](/docs/guides/content-authoring.md), [G-006](/docs/decisions.md#g-006-버그-줄-찾기와-코드-줄-순서-맞추기--확정), [이전 검토 기록](/docs/reviews/2026-11-29-go-basics-fix-fill-review.md)

## 검토 범위와 방법

| 대상 | 파일 |
|---|---|
| `first-program.order-hello` (`parsons`, 체크 채점) | `lessons/01-first-program/exercises/007-order-hello.yaml` |
| `variables.find-copied-value` (`find_bug_line`) | `lessons/02-variables/exercises/008-find-copied-value.yaml` |
| `variables.order-double` (`parsons`, 순서 채점) | `lessons/02-variables/exercises/009-order-double.yaml` |

1. 초안 작성 대화를 보지 않고 세 파일, 두 레슨의 `lesson.yaml`·`lesson.mdx`, 같은 레슨의 기존 문제, `content/misconceptions/go.yaml`, 작성 가이드의 두 유형 절, G-006, 유형 구현(`types/parsons.ts`, `types/find-bug-line.ts`), 이전 검토 기록을 읽었습니다.
1. 정답이 하나로 정해지는지(순서 채점은 다른 맞는 순서가 거절되지 않는지), 방해 줄이 분명히 틀렸는지와 틀린 조합이 체크를 통과할 수 없는지, 버그 줄 찾기의 정답 줄 집합과 원인 보기, 증상이 줄을 드러내지 않는지, 힌트 단계와 해설, 한국어 표현을 봤습니다.
1. 정답 순서, 방해 줄을 넣은 조합, 버그 코드와 고친 코드를 저장소 밖 임시 폴더에서 `go1.27.3`으로 실행해 출력과 컴파일 오류 문구를 확인했습니다.

## 1차 판단과 고친 내용

세 문제 모두 처음에는 수정 필요였습니다. Go 사실 오류나 채점이 틀어지는 결함은 없었습니다.

| 문제 | 지적 | 고친 내용 |
|---|---|---|
| order-hello | 힌트가 방해 줄을 하나씩 바로 가리킴 | 뼈대 → 비슷한 조각 고르기 → 구체적인 기호 순으로 좁힘 |
| order-hello | 해설의 "패키지 이름은 따옴표로" 부정확 | "가져올 패키지는 큰따옴표로", 실제 오류 `missing import path`를 더함 |
| find-copied-value | 원인 보기 하나가 증상과 모순(연결되어 있다면 `1200`이 나와야 함) | "`price = 1200`이 새 변수를 만든다"는 보기로 바꿈 |
| find-copied-value | 해설 첫 문장(한 줄이 원인)과 끝 문장(두 줄 다 정답)이 어긋남 | "두 줄의 순서가 원인"으로 시작 |
| find-copied-value | 6번 줄(`price := 1000`)을 고칠 여지 | 지문에 "`price`를 `1200`으로 바꾼 뒤"를 넣음 |
| find-copied-value | 힌트에 레슨에 없는 용어 "대입" | "다른 변수로 새 변수를 만들면 그 순간의 값이 들어가요" |
| order-increase | 레슨 코드(`count := 1` …)와 기존 문제를 거의 그대로 반복 | `steps := 3` → `steps = steps * 2` → `6`으로 바꾸고 ID를 `order-double`로 |
| order-increase | variables 레슨 문제가 `:=`/`=` 오개념에 몰림 | 쓰지 않는 변수 방해 줄 `total := 0`(`go.mc.unused-variable-ok`)을 더해 레슨 목표 3도 다룸, 난이도 2 |
| order-increase | 힌트 순서, `replaces` 누락, 지문·해설 표현 | 힌트를 뼈대 → 출력 순서 → 기호 순으로, `replaces: double`, 해설에 전체 순서 |
| 공통 | 레슨 `targetCount`와 가이드 문제 수 | `targetCount` 7·9, 가이드 "예시 과정"을 18개로 |

## 2차 판단

세 문제 모두 승인했습니다. 009는 다시 실행해 정답 순서가 `6`을 출력하고, 두 방해 줄의 컴파일 오류 문구가 해설과 같음을 확인했습니다.

## 남은 한계

- find-copied-value의 틀린 원인 보기 두 개는 연결할 오개념이 목록에 없습니다(값 복사에 관한 오개념이 아직 없음). 값이 복사된다는 점은 레슨 본문보다 기존 문제 `variables.mcq-trace-copy`의 해설에서 다룹니다.
- 레슨이 둘뿐이라 줄 순서 맞추기의 정답 프로그램이 짧습니다. 레슨이 늘면 반복문·조건문처럼 순서가 의미 있는 프로그램으로 넓힙니다.

## 확인 결과

- `pnpm content:check:run`: 오류 0개, 경고 0개(버그 줄 찾기 1/1, 줄 순서 2/2 통과)
- `pnpm content:build`: 문제 18개 포함
