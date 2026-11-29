import { describe, expect, it } from 'vitest';
import { checkSpec, gradeSubmission, leakFingerprints, redactSpec, verifySpec } from '../index.ts';
import { observeSymptom } from './find-bug-line.ts';

const code = [
  'package main',
  '',
  'import "fmt"',
  '',
  'func main() {',
  '\tsum := 0',
  '\tfor i := 1; i < 3; i++ {',
  '\t\tsum += i',
  '\t}',
  '\tfmt.Println(sum)',
  '}',
  '',
].join('\n');

const spec = {
  code,
  bugLines: [7],
  symptom: '1부터 3까지 더하면 6이어야 하는데 3이 나와요.',
  symptomCheck: { stdout: ['3'] },
  fixedCode: code.replace('i < 3', 'i <= 3'),
  causeOptions: [
    { id: 'bound', text: '반복 조건이 3을 빼먹어요.', correct: true },
    { id: 'init', text: '`sum`을 0으로 시작해서요.', misconception: 'go-basics.mc.zero-value' },
  ],
};

describe('find_bug_line', () => {
  it('shows the code and the symptom, never the answer key', () => {
    expect(checkSpec('find_bug_line', spec)).toMatchObject({ ok: true });
    const pub = redactSpec('find_bug_line', spec, { shuffleSeed: 's' }) as Record<string, unknown>;
    expect(Object.keys(pub).sort()).toEqual(['causeOptions', 'code', 'symptom']);
    expect(pub['code']).toBe(code.replace(/\n$/, ''));
    expect(JSON.stringify(pub)).not.toContain('correct');
  });

  it('grades the line and the cause', () => {
    const grade = (answer: unknown) => gradeSubmission({ typeId: 'find_bug_line', spec, answer });
    expect(grade({ line: 7, causeId: 'bound' })).toMatchObject({ correct: true, score: 1 });
    expect(grade({ line: 7, causeId: 'init' })).toMatchObject({
      correct: false,
      score: 0.5,
      misconceptionIds: ['go-basics.mc.zero-value'],
    });
    expect(grade({ line: 7 })).toMatchObject({ correct: false, score: 0.5 });
    const wrong = grade({ line: 8, causeId: 'bound' });
    expect(wrong).toMatchObject({ correct: false, score: 0 });
    expect(wrong.feedback.map((f) => f.code)).toContain('FIND_BUG_WRONG_LINE');
    expect(grade({ line: 99 }).feedback.map((f) => f.code)).toContain('FIND_BUG_LINE_OUT_OF_RANGE');
  });

  it('rejects lines past the end and more than one correct cause', () => {
    expect(checkSpec('find_bug_line', { ...spec, bugLines: [13] })).toMatchObject({ ok: false });
    const causes = spec.causeOptions.map((c) => ({ ...c, correct: true }));
    expect(checkSpec('find_bug_line', { ...spec, causeOptions: causes })).toMatchObject({
      ok: false,
    });
  });

  it('warns when the fix changes lines outside the answer', () => {
    const issues = verifySpec('find_bug_line', { ...spec, bugLines: [6] });
    expect(issues.map((i) => i.code)).toContain('FIND_BUG_FIX_OUTSIDE_LINES');
  });

  it('fingerprints the fix and the correct cause', () => {
    const prints = leakFingerprints('find_bug_line', spec);
    expect(prints.some((p) => p.includes('i <= 3'))).toBe(true);
    expect(prints.some((p) => p.includes('반복 조건'))).toBe(true);
  });

  it('compares runs with the symptom', () => {
    const exit = (stdout: string, exitCode = 0) =>
      ({ kind: 'exit', exitCode, stdout, stderr: '' }) as const;
    expect(observeSymptom({ stdout: ['3'] }, exit('3\n'))).toMatchObject({
      shown: true,
      clean: true,
    });
    expect(observeSymptom({ stdout: ['3'] }, exit('6\n'))).toMatchObject({ shown: false });
    expect(observeSymptom({ exit: 1 }, exit('', 1))).toMatchObject({ shown: true, clean: false });
    const panic = {
      kind: 'panic',
      stdout: '',
      stderr: 'panic: runtime error: index out of range [3] with length 3\n',
    } as const;
    expect(observeSymptom({ panic: 'index out of range' }, panic)).toMatchObject({ shown: true });
    expect(observeSymptom({ stdout: [] }, panic)).toMatchObject({ shown: false, clean: false });
  });
});
