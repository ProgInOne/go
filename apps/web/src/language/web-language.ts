import type { WebKitExtensions, WebLanguageKit } from '@proginone/web-kit/language';

/**
 * Exercise type names of this app (exercise-kit `EXERCISE_TYPE_IDS`), named as in G-003~G-006.
 * Screens not yet in web-kit read this directly; shared screens get it from `GO_WEB_LANGUAGE`.
 */
export const TYPE_LABELS: Readonly<Record<string, string>> = {
  mcq_single: '객관식',
  mcq_multi: '복수 선택',
  true_false: '참/거짓',
  predict_output: '실행 결과 예측',
  implement_function: '함수 작성',
  fix_bug: '버그 고치기',
  fill_blank: '빈칸 채우기',
  find_bug_line: '버그 줄 찾기',
  parsons: '줄 순서 맞추기',
};

/** The Go language of the shared web screens (core third extraction 3b, `WebLanguageKit`). */
export const GO_WEB_LANGUAGE: WebLanguageKit = {
  exercises: { typeLabels: TYPE_LABELS },
  // Go code runs on the server (G-002); the browser never sends a run with the answer.
  run: { kind: 'server' },
  codeLanguage: {
    // Any other course language (the API leaves it open, JS D-092) or none: no highlighting.
    keyOf: (courseLang) => (courseLang === 'go' ? 'go' : null),
    fenceKey: (lang) => (lang === 'go' || lang === 'golang' ? 'go' : null),
    courseLabels: { go: 'Go' },
  },
  texts: {
    autocompleteDescription:
      '입력하는 동안 Go 키워드와 이름(fmt.Println 같은 표준 함수 포함)을 제안해요. 처음 배울 때는 직접 끝까지 써 보는 편이 문법을 익히는 데 도움이 돼서 기본으로 꺼 두었어요.',
  },
};

/** Go-only additions to the shared screens. */
export const GO_WEB_EXTENSIONS: WebKitExtensions = {
  settingsMenu: [{ to: '/settings/go', label: 'Go 실행 환경' }],
  shortcutItems: [
    {
      group: '학습 화면',
      items: [{ keys: [['mod', 'Enter']], action: '레슨 예제 실행 (예제 안에 포커스가 있을 때)' }],
    },
    {
      group: '문제',
      items: [
        {
          keys: [['Enter'], ['Delete'], ['Alt', '↑'], ['Alt', '↓']],
          action: '줄 순서 맞추기: 조각 추가 / 되돌리기 / 줄 옮기기',
        },
      ],
    },
  ],
};
