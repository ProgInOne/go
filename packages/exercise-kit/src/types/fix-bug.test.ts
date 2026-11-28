import { describe, expect, it } from 'vitest';
import { checkSpec, redactSpec } from '../index.ts';
import { goTokens, tokenEditDistance } from './fix-bug.ts';

const spec = {
  buggy: 'package main\n\nfunc Add(a, b int) int {\n\treturn a - b\n}\n',
  solution: 'package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}\n',
  entry: 'Add',
  checks: [
    { id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] },
    { id: 'builds', kind: 'compile' },
  ],
  bugDescription: '더하기를 해야 하는데 결과가 작아요.',
  maxEditDistance: 3,
};

describe('fix_bug', () => {
  it('shows the buggy code and the symptom, never the fix', () => {
    expect(checkSpec('fix_bug', spec)).toMatchObject({ ok: true });
    const pub = redactSpec('fix_bug', spec);
    expect(pub).toMatchObject({
      buggy: spec.buggy,
      bugDescription: spec.bugDescription,
      entry: 'Add',
    });
    expect(pub).not.toHaveProperty('solution');
    expect((pub as { checks: unknown[] }).checks).toContainEqual({
      id: 'builds',
      kind: 'compile',
      description: '컴파일 오류 없이 컴파일됨',
      hidden: false,
    });
  });

  it('refuses exit checks with entry and needs a bug description', () => {
    expect(
      checkSpec('fix_bug', { ...spec, checks: [{ id: 'e', kind: 'exit', code: 0 }] }),
    ).toMatchObject({ ok: false });
    expect(checkSpec('fix_bug', { ...spec, bugDescription: '' })).toMatchObject({ ok: false });
  });

  it('measures rewriting in tokens, ignoring comments and layout', () => {
    const a = goTokens('return a - b // 빼기');
    expect(a).toEqual(['return', 'a', '-', 'b']);
    expect(tokenEditDistance(a, goTokens('return a + b'))).toBe(1);
    expect(tokenEditDistance(a, goTokens('return   a\n-\tb'))).toBe(0);
    expect(tokenEditDistance(goTokens('x := "a b"'), goTokens('x := "a  b"'))).toBe(1);
  });
});
