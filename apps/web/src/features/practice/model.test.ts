import { EXERCISE_TYPE_IDS } from '@proginone/exercise-kit';
import { describe, expect, it } from 'vitest';
import { TYPE_LABELS } from './model.ts';

describe('TYPE_LABELS', () => {
  it('names every exercise type, so no screen shows a raw id or "보관된 문제"', () => {
    expect(Object.keys(TYPE_LABELS).sort()).toEqual([...EXERCISE_TYPE_IDS].sort());
  });
});
