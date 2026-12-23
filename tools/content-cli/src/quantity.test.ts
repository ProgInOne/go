import { describe, expect, it } from 'vitest';
import { GO_QUANTITY } from './quantity.ts';

describe('GO_QUANTITY', () => {
  it('classifies Go exercise types into the problem categories', () => {
    const category = (type: string, difficulty = 2) =>
      GO_QUANTITY.categoryOf({ type, difficulty, spec: {} });
    expect(category('mcq_single')).toBe('concept');
    expect(category('true_false')).toBe('concept');
    expect(category('predict_output')).toBe('code');
    expect(category('parsons')).toBe('code');
    expect(category('fix_bug', 3)).toBe('debug');
    expect(category('implement_function', 3)).toBe('implement');
    // L4 이상 디버깅·구현은 응용으로 센다.
    expect(category('fix_bug', 4)).toBe('apply');
    expect(category('implement_function', 4)).toBe('apply');
    expect(category('web_task')).toBeNull();
  });

  it('uses the Go ranges, labels and assessment range of G-007', () => {
    expect(GO_QUANTITY.familyOf({} as never)).toBe('go');
    expect(GO_QUANTITY.familyLabel('go')).toBe('Go');
    expect(GO_QUANTITY.unitRanges['go']).toEqual({
      core: { min: 12, max: 20 },
      standard: { min: 7, max: 14 },
      minor: { min: 5, max: 10 },
    });
    expect(GO_QUANTITY.conceptMinimums['go']).toEqual({ core: 5, standard: 3, minor: 2 });
    expect(GO_QUANTITY.assessmentRange?.({} as never)).toEqual({ min: 10, max: 20 });
  });

  it('enforces the quantity rules as errors except the upper bound (G-007)', () => {
    expect(GO_QUANTITY.levels['go']).toEqual({
      'unit-count': 'error',
      'unit-count-over': 'warning',
      'concept-min': 'error',
      'type-mix': 'error',
      'type-diversity': 'error',
      'assessment-coverage': 'error',
    });
  });
});
