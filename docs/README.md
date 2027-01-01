# ProgInOne Go 문서 지도

ProgInOne Go 저장소의 모든 문서 목록과 읽는 순서입니다.
문서를 추가하거나 삭제하면 이 목록도 함께 갱신합니다.

제품 요구사항(PRD)과 학습 엔진, 콘텐츠 시스템, AI 시스템 등 공통 설계는 [JavaScript 저장소의 문서](https://github.com/ProgInOne/javascript/blob/develop/docs/README.md)가 원천입니다. 이 저장소에는 Go에만 해당하는 결정과 설계를 적습니다.

## 처음 읽는 순서

1.  [결정 기록](/docs/decisions.md): Go 저장소의 결정과 출발점이 된 공통 결정
1.  [기여 가이드](/CONTRIBUTING.md): 브랜치, 커밋, 리뷰, 완료 정의

## 공통 문서

| 문서 | 설명 |
|---|---|
| [용어집](/docs/glossary.md) | Go 저장소에만 있는 용어 |
| [결정 기록](/docs/decisions.md) | 합의된 결정과 근거 (추가 전용, `G-nnn`) |
| [문서 작성 규칙](/docs/documentation-style.md) | Google 문서화 가이드 기반 작성 규칙 |
| [기여 가이드](/CONTRIBUTING.md) | 브랜치, 커밋, 리뷰, 완료 정의 |
| [변경 이력](/CHANGELOG.md) | 릴리스별 변경 사항 |
| [플랫폼 변경·기능 현황](https://github.com/ProgInOne/core/blob/develop/docs/platform-changes.md) | 공통 패키지 변화와 앱별 적용 현황. 작업 시작 전에 Go 열의 미적용 항목과 core 릴리스별 할 일을 확인합니다 |

## 설계

| 문서 | 설명 |
|---|---|
| [Go 코드 실행과 채점](/docs/design/go-code-execution.md) | 도구 체인, wasip1 컴파일과 최소 WASI 실행, 서버 채점, 문제 유형 순서, 에디터, 콘텐츠 실행 검증 |
| [Go 기초 커리큘럼](/docs/design/go-curriculum.md) | Go 기초 과정의 모듈·레슨·개념, 문제 수·유형·난이도 기준, 검토·승인 절차 (G-007) |

## 가이드

| 문서 | 설명 |
|---|---|
| [시작하기](/docs/guides/getting-started.md) | 서버·웹 실행, 포트와 데이터 위치, 설정, 테스트 |
| [콘텐츠 작성 가이드](/docs/guides/content-authoring.md) | 지금 쓸 수 있는 콘텐츠, 디렉터리 구조, 검사와 빌드, 예시 과정 |
| [테스트 가이드](/docs/guides/testing.md) | 테스트 종류와 CI 검사, E2E 서버와 포트, 시각 회귀 기준 이미지 |

## 검토 기록

콘텐츠 AI 교차 검토([JS D-027](https://github.com/ProgInOne/javascript/blob/develop/docs/decisions.md))의 판단과 수정 내용입니다.

| 문서 | 대상 |
|---|---|
| [Go 기초 시작하기 모듈 검토 (2026-11-23)](/docs/reviews/2026-11-23-go-basics-start-review.md) | 레슨 2개, 문제 6개 (`go-basics.start`), Go 개념·오개념 목록 |
| [Go 기초 난이도 3 문제 검토 (2026-11-24)](/docs/reviews/2026-11-24-go-basics-level3-review.md) | 난이도 3 문제 2개 (`go-basics.start`), 레슨 연습 목표 수 |
| [Go 기초 실행 예제·코드 문제 검토 (2026-11-25)](/docs/reviews/2026-11-25-go-basics-code-review.md) | 레슨 실행 예제 3개, 출력 예측 2개·코드 작성 2개 (`go-basics.start`), 레슨 연습 목표 수 |
| [Go 기초 버그 고치기·빈칸 채우기 검토 (2026-11-29)](/docs/reviews/2026-11-29-go-basics-fix-fill-review.md) | 버그 고치기 2개·빈칸 채우기 1개, 코드 작성 2개의 소스 검사 (`go-basics.start`), 레슨 연습 목표 수 |
| [Go 기초 변수 단원 오개념 추가 검토 (2026-11-30)](/docs/reviews/2026-11-30-go-basics-variables-misconceptions-review.md) | 변수 단원 오개념 3개 추가와 오답 보기 연결 (`go-basics.start`) |
| [Go 기초 값과 연산·조건과 분기 검토 (2026-12-23)](/docs/reviews/2026-12-23-values-control-review.md) | 모듈 2·3 전체와 모듈 1 추가 문제 2개 (개념 18개, 문제 80개) |
| [Go 기초 반복문·함수·배열과 슬라이스 검토 (2026-12-23)](/docs/reviews/2026-12-23-loops-functions-slices-review.md) | 모듈 4~6 전체 (개념 27개, 문제 138개) |
| [Go 기초 맵·문자열과 포인터·구조체 검토 (2026-12-23)](/docs/reviews/2026-12-23-maps-strings-structs-review.md) | 모듈 7~8 전체 (개념 18개, 문제 98개) |
| [Go 기초 인터페이스·오류와 동시성 검토 (2026-12-23)](/docs/reviews/2026-12-23-interfaces-concurrency-review.md) | 모듈 9~10 전체 (개념 18개, 문제 87개) |
| [Go 기초 연습 문제 증량 검토 — 모듈 1~6 (2027-01-01)](/docs/reviews/2027-01-01-practice-expand-1-6-review.md) | 모듈 1~6 레슨 17개에 문제 4개씩 추가 (문제 68개) |
| [Go 기초 연습 문제 증량 검토 — 모듈 7~10 (2027-01-01)](/docs/reviews/2027-01-01-practice-expand-7-10-review.md) | 모듈 7~10 레슨 13개에 문제 4개씩 추가 (문제 52개) |

## 예정 문서

해당 작업을 시작할 때 작성합니다. 아직 내용이 없으므로 파일을 만들지 않습니다.

| 문서 | 작성 시점 |
|---|---|
| 패키지별 `README.md` | 각 패키지 생성 시 ([exercise-kit](/packages/exercise-kit/README.md), [go-runner](/packages/go-runner/README.md), [server](/apps/server/README.md)) |
