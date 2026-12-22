import type { GoRunRequest, GoRunResult, GoRunner } from '@proginone/go-runner';
import { describe, expect, it } from 'vitest';
import { verifyGenerated } from './verify-generated.ts';

const runResult = (stdout: string): GoRunResult =>
  ({
    phase: 'run',
    compileMs: 1,
    run: { reason: 'exit', exitCode: 0, stdout, stderr: '', durationMs: 1 },
  }) as unknown as GoRunResult;

/** A fake Go runner: programs that print BUG print 3, fixed ones print 6, others print 2. */
function fakeRunner(): GoRunner {
  return {
    run: (request: GoRunRequest) => {
      const code = request.files.map((f) => f.content).join('\n');
      if (code.includes('BUG')) return Promise.resolve(runResult('3\n'));
      if (code.includes('FIXED')) return Promise.resolve(runResult('6\n'));
      return Promise.resolve(runResult('2\n'));
    },
    format: (source: string) => Promise.resolve({ ok: true, source }),
    analyze: () => Promise.resolve({ ok: true, facts: {} }),
    prewarm: () => Promise.resolve(),
  } as unknown as GoRunner;
}

const runner = fakeRunner();

describe('verifyGenerated (Go server run)', () => {
  it('derives the predict_output answer key from deterministic runs', async () => {
    const verdict = await verifyGenerated(
      {
        type: 'predict_output',
        spec: { code: 'package main\n\nfunc main() { print(2) }', answerKind: 'output' },
      },
      runner,
    );
    expect(verdict).toEqual({
      status: 'pass',
      expected: { kind: 'output', lines: ['2'] },
      messages: [],
    });
  });

  it('reports a program whose output changes between runs as a fail', async () => {
    let flip = false;
    const flaky = {
      ...runner,
      run: (): Promise<GoRunResult> => {
        flip = !flip;
        return Promise.resolve(runResult(flip ? '1\n' : '2\n'));
      },
    } as unknown as GoRunner;
    const verdict = await verifyGenerated(
      {
        type: 'predict_output',
        spec: { code: 'package main', answerKind: 'output' },
      },
      flaky,
    );
    expect(verdict.status).toBe('fail');
    expect(verdict.messages.join(' ')).toContain('결과가 다릅니다');
  });

  it('passes find_bug_line when the buggy code shows the symptom and fixedCode runs clean', async () => {
    const verdict = await verifyGenerated(
      {
        type: 'find_bug_line',
        spec: {
          code: 'package main // BUG',
          bugLines: [1],
          symptom: '3이 출력돼요.',
          symptomCheck: { stdout: ['3'] },
          fixedCode: 'package main // FIXED',
        },
      },
      runner,
    );
    expect(verdict).toMatchObject({ status: 'pass' });
  });

  it('fails a candidate whose type needs no execution verification', async () => {
    const verdict = await verifyGenerated(
      { type: 'mcq_single', spec: { options: [], correct: 'a' } },
      runner,
    );
    expect(verdict).toEqual({ status: 'fail', messages: ['실행할 코드가 없는 유형입니다'] });
  });
});
