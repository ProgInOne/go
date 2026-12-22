import { describe, expect, it } from 'vitest';
import { goLanguage } from './language.ts';

describe('goLanguage generated verification hook', () => {
  const hook = goLanguage().generatedVerificationNeedsRun;
  if (!hook) throw new Error('generatedVerificationNeedsRun hook is missing');
  const needs = (type: string, spec: unknown) => hook(type, spec);

  it('sends find_bug_line and unkeyed predict_output candidates to execution verification', () => {
    expect(needs('find_bug_line', {})).toBe(true);
    expect(needs('predict_output', { code: 'package main' })).toBe(true);
    expect(
      needs('predict_output', {
        code: 'package main',
        expected: { kind: 'output', lines: ['1'] },
      }),
    ).toBe(false);
  });

  it('keeps each type’s own requiresRun for the rest', () => {
    expect(needs('implement_function', {})).toBe(true);
    expect(needs('fix_bug', {})).toBe(true);
    expect(needs('fill_blank', { mode: 'code' })).toBe(true);
    expect(needs('fill_blank', { mode: 'text' })).toBe(false);
    expect(needs('mcq_single', {})).toBe(false);
  });
});
