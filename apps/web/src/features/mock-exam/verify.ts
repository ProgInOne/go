import type { MockExamVerificationResult, MockExamVerificationTask } from '@proginone/shared';
import { verifyGeneratedCandidate } from './api.ts';

/**
 * Execution verification of one AI-generated candidate (D-104) in this app. Go runs code on the
 * server (`runSource: server`), so the app's `/generated-exercises/:id/verify` route runs the
 * hidden checks with the learner's Go and returns the verdict; it goes back to
 * `POST /mock-exams/:id/verifications`.
 */
export async function verifyCandidate(
  task: MockExamVerificationTask,
): Promise<MockExamVerificationResult> {
  try {
    const verdict = await verifyGeneratedCandidate(task.candidateId);
    return {
      candidateId: task.candidateId,
      status: verdict.status,
      ...(verdict.expected === undefined ? {} : { expected: verdict.expected }),
      messages: verdict.messages.slice(0, 20),
    };
  } catch (error) {
    return {
      candidateId: task.candidateId,
      status: 'fail',
      messages: [
        `실행 검증을 할 수 없습니다: ${error instanceof Error ? error.message : String(error)}`.slice(
          0,
          300,
        ),
      ],
    };
  }
}
