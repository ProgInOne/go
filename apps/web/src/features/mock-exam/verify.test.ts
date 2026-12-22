import type { MockExamVerificationTask } from '@proginone/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { verifyCandidate } from './verify.ts';

/** Serves the verdict of the app's `/generated-exercises/:id/verify` route. */
function stubVerify(response: unknown, status = 200) {
  const calls: { path: string; body: unknown }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((input: string, init: RequestInit = {}) => {
      const path = input.replace(/^\/api\/v1/, '');
      const body: unknown = typeof init.body === 'string' ? JSON.parse(init.body) : undefined;
      calls.push({ path, body });
      return Promise.resolve(
        new Response(JSON.stringify(response), {
          status,
          headers: { 'content-type': 'application/json' },
        }),
      );
    }),
  );
  return calls;
}

const task = (over: Partial<MockExamVerificationTask> = {}): MockExamVerificationTask => ({
  candidateId: 'gen.c1',
  type: 'predict_output',
  difficulty: 2,
  spec: {},
  conceptIds: ['go.concept'],
  ...over,
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('verifyCandidate', () => {
  it('asks the server to verify the candidate with Go and returns its verdict', async () => {
    const expected = { kind: 'output', lines: ['2'] };
    const calls = stubVerify({
      status: 'pass',
      expected,
      messages: ['기대값 출력 1줄: 2'],
    });
    const outcome = await verifyCandidate(task());
    expect(calls).toEqual([{ path: '/generated-exercises/gen.c1/verify', body: {} }]);
    expect(outcome).toEqual({
      candidateId: 'gen.c1',
      status: 'pass',
      expected,
      messages: ['기대값 출력 1줄: 2'],
    });
  });

  it('carries a failed verdict with its messages', async () => {
    stubVerify({
      status: 'fail',
      messages: ['모범 답안이 통과하지 못합니다(small)'],
    });
    const outcome = await verifyCandidate(task({ type: 'implement_function' }));
    expect(outcome).toMatchObject({
      candidateId: 'gen.c1',
      status: 'fail',
      messages: ['모범 답안이 통과하지 못합니다(small)'],
    });
  });

  it('turns a server failure into a fail verdict', async () => {
    stubVerify(
      {
        error: {
          code: 'EXERCISE_NOT_RUNNABLE',
          message: 'Go 코드를 실행할 수 없어요.',
          retryable: false,
        },
      },
      409,
    );
    const outcome = await verifyCandidate(task());
    expect(outcome.status).toBe('fail');
    expect(outcome.messages.join(' ')).toContain('Go 코드를 실행할 수 없어요.');
  });
});
