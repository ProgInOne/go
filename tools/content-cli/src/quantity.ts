import type { QuantityCategory, QuantityLanguageKit } from '@proginone/content-kit';

/**
 * Go 콘텐츠의 문제 수·유형 기준 (G-007, docs/design/go-curriculum.md#문제-수유형난이도-기준).
 * content-cli의 분량 규칙과 report가 이 설정을 씁니다.
 *
 * 작성 중에는 규칙을 warning으로 두어 증분 PR이 통과하게 하고, 과정을 다 채운
 * 마지막 PR에서 unit-count·concept-min·type-mix·type-diversity·assessment-coverage를
 * error로 올렸습니다(G-007). unit-count-over만 warning으로 남깁니다.
 */

const APPLY_MIN_DIFFICULTY = 4;

type Category = QuantityCategory;

function baseCategory(type: string): Exclude<Category, 'apply'> | null {
  switch (type) {
    case 'mcq_single':
    case 'mcq_multi':
    case 'true_false':
      return 'concept';
    case 'predict_output':
    case 'fill_blank':
    case 'parsons':
    case 'find_bug_line':
      return 'code';
    case 'fix_bug':
      return 'debug';
    case 'implement_function':
      return 'implement';
    default:
      return null;
  }
}

export const GO_QUANTITY: QuantityLanguageKit = {
  familyOf: () => 'go',
  categoryOf: (exercise) => {
    const base = baseCategory(exercise.type);
    if (base === null) return null;
    if ((base === 'debug' || base === 'implement') && exercise.difficulty >= APPLY_MIN_DIFFICULTY)
      return 'apply';
    return base;
  },
  unitRanges: {
    go: {
      core: { min: 12, max: 20 },
      standard: { min: 7, max: 14 },
      minor: { min: 5, max: 10 },
    },
  },
  conceptMinimums: {
    go: { core: 5, standard: 3, minor: 2 },
  },
  categoryTargets: {
    go: {
      concept: { min: 0.3, max: 0.3 },
      code: { min: 0.3, max: 0.3 },
      debug: { min: 0.15, max: 0.15 },
      implement: { min: 0.15, max: 0.15 },
      apply: { min: 0.1, max: 0.1 },
    },
  },
  // 과정 공개부터 기준 미달은 오류로 막는다. 상한 초과(unit-count-over)만 경고로 둔다.
  levels: {
    go: {
      'unit-count': 'error',
      'unit-count-over': 'warning',
      'concept-min': 'error',
      'type-mix': 'error',
      'type-diversity': 'error',
      'assessment-coverage': 'error',
    },
  },
  familyLabel: () => 'Go',
  assessmentRange: () => ({ min: 10, max: 20 }),
};
