import type { UserDb } from '@proginone/learner-store/connection';
import { ensureLearner } from '@proginone/learner-store/learners';
import { getGeneratedExercise } from '@proginone/learner-store/mock-exams';
import type { GoRunner } from '@proginone/go-runner';
import type { ContentAccess } from '@proginone/server-kit/content/access';
import { AppError, type AppEnv } from '@proginone/server-kit/http/errors';
import { contentIdParam, limitBody } from '@proginone/server-kit/http/input';
import { Hono } from 'hono';
import { verifyGenerated } from '../../services/mock-exam/verify-generated.ts';

/** Where the Go runner for candidate verification comes from (GoService in the app). */
export interface VerificationRunnerSource {
  verificationRunner(): GoRunner | null;
}

/**
 * `POST /generated-exercises/:id/verify` (D-104, Go app extension): the execution verification
 * of one draft generated candidate from the mock exam's verification handshake
 * (`job.verificationTasks`). Go runs code on the server (`runSource: server`), so the hidden
 * checks run here with the learner's Go instead of a browser sandbox, and the route answers the
 * verdict the creation screen posts to `POST /mock-exams/:id/verifications`. Only the learner's
 * own drafts are served, so an exam item's answers never leak.
 */
export function generatedExerciseRoutes(
  content: ContentAccess,
  userDb: UserDb,
  runners: VerificationRunnerSource,
) {
  return new Hono<AppEnv>().post('/:id/verify', limitBody(64 * 1024), async (c) => {
    const id = contentIdParam(c.req.param('id'));
    const learnerId = ensureLearner(userDb).id;
    const row = getGeneratedExercise(userDb.orm, learnerId, id);
    if (!row) {
      throw new AppError('NOT_FOUND', 404, '검증할 생성 문제를 찾을 수 없습니다.', {
        details: { id },
      });
    }
    if (row.status !== 'draft') {
      throw new AppError('MOCK_EXAM_NOT_VERIFYING', 409, '검증 중인 후보 문제가 아닙니다.', {
        details: { id, status: row.status },
      });
    }
    const runner = runners.verificationRunner();
    if (!runner) {
      throw new AppError('EXERCISE_NOT_RUNNABLE', 409, 'Go 코드를 실행할 수 없어요.', {
        details: { reason: 'go-unavailable' },
      });
    }
    const registry = content.language.registry;
    let spec: Record<string, unknown>;
    try {
      spec = registry.parseSpec(row.type, row.specJson) as Record<string, unknown>;
    } catch (error) {
      return c.json({
        status: 'fail' as const,
        messages: [
          `스펙을 읽을 수 없습니다: ${error instanceof Error ? error.message : String(error)}`.slice(
            0,
            300,
          ),
        ],
      });
    }
    return c.json(await verifyGenerated({ type: row.type, spec }, runner));
  });
}
