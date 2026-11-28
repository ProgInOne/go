import {
  codeTextSchema,
  leakSet,
  misconceptionIdSchema,
  type ExerciseTypeDef,
} from '@proginone/exercise-core';
import { z } from 'zod';
import {
  buildCodePlan,
  codeAnswerSchema,
  codeCheckSchema,
  goIdentifierSchema,
  gradeCode,
  publicCheckSchema,
  redactChecks,
  refineCodeChecks,
  solutionKeyLines,
  verifyCodeFiles,
  type CodeAnswer,
} from '../code-checks.ts';
import type { GoRun, GoRunPlan } from '../run-contract.ts';

// fix_bug for Go (G-005, the JavaScript type's spec in Go): the learner gets code with a bug and
// its symptom, fixes it, and the server grades the fixed code with the same checks as
// implement_function. Rewriting much more than the bug needs keeps the verdict but scores less.

const VERSION = 1;

/** Score multiplier when the learner changed more tokens than `maxEditDistance` (JS value). */
export const REWRITE_PENALTY = 0.8;

export const fixBugSpecSchema = z
  .object({
    /** The code with the bug, given to the learner (may not compile). */
    buggy: codeTextSchema.min(1),
    /** The fixed code (answer key). */
    solution: codeTextSchema.min(1),
    entry: goIdentifierSchema.optional(),
    checks: z.array(codeCheckSchema).min(1).max(30),
    /** The symptom only, shown to the learner ("합계가 1 작게 나와요"). */
    bugDescription: z.string().min(1).max(1_000),
    /** Token edit budget; beyond it the score is multiplied by REWRITE_PENALTY. */
    maxEditDistance: z.int().min(1).max(10_000).optional(),
    /** The misconception this bug stands for; reported while the submission is still wrong. */
    bugMisconception: misconceptionIdSchema.optional(),
  })
  .superRefine((spec, ctx) => {
    refineCodeChecks(spec.entry, spec.checks, ctx);
  });
export type FixBugSpec = z.infer<typeof fixBugSpecSchema>;

export const fixBugPublicSpecSchema = z.object({
  buggy: z.string(),
  entry: z.string().optional(),
  checks: z.array(publicCheckSchema),
  bugDescription: z.string(),
  maxEditDistance: z.int().optional(),
});
export type FixBugPublicSpec = z.infer<typeof fixBugPublicSpecSchema>;

export const fixBugAnswerSchema = codeAnswerSchema;
export type FixBugAnswer = CodeAnswer;

const TOKEN =
  /[A-Za-z_][A-Za-z0-9_]*|\d+(?:\.\d+)?|"(?:[^"\\\n]|\\.)*"|`[^`]*`|'(?:[^'\\\n]|\\.)*'|:=|==|!=|<=|>=|&&|\|\||\+\+|--|[^\s\w]/g;
const MAX_TOKENS = 4_000;

/** Go-ish tokens, without comments: enough to measure how much the learner rewrote. */
export function goTokens(code: string): string[] {
  const noComments = code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
  return (noComments.match(TOKEN) ?? []).slice(0, MAX_TOKENS);
}

/** Levenshtein distance over tokens (two rows of memory). */
export function tokenEditDistance(a: readonly string[], b: readonly string[]): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (cur[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[b.length] ?? 0;
}

export const fixBug: ExerciseTypeDef<FixBugSpec, FixBugPublicSpec, FixBugAnswer, GoRun, GoRunPlan> =
  {
    id: 'fix_bug',
    version: VERSION,
    category: 'production',
    specSchema: fixBugSpecSchema,
    publicSpecSchema: fixBugPublicSpecSchema,
    answerSchema: fixBugAnswerSchema,
    requiresRun: () => true,

    redact(spec) {
      return {
        buggy: spec.buggy,
        checks: redactChecks(spec.entry, spec.checks),
        bugDescription: spec.bugDescription,
        ...(spec.entry === undefined ? {} : { entry: spec.entry }),
        ...(spec.maxEditDistance === undefined ? {} : { maxEditDistance: spec.maxEditDistance }),
      };
    },

    buildRunPlan(spec, answer, options) {
      return buildCodePlan(spec.entry, spec.checks, answer.code, options.purpose);
    },

    grade({ spec, answer, run }) {
      const { allPassed, ...result } = gradeCode({
        typeId: 'fix_bug',
        version: VERSION,
        entry: spec.entry,
        checks: spec.checks,
        run,
      });
      if (!allPassed) {
        if (spec.bugMisconception && result.engineApplicable) {
          result.misconceptionIds = [
            ...new Set([...result.misconceptionIds, spec.bugMisconception]),
          ];
        }
        return result;
      }
      if (spec.maxEditDistance !== undefined) {
        const distance = tokenEditDistance(goTokens(spec.buggy), goTokens(answer.code));
        if (distance > spec.maxEditDistance) {
          result.score *= REWRITE_PENALTY;
          result.feedback.push({
            level: 'info',
            code: 'REWRITE_PENALTY',
            message: `버그를 고치는 데 필요한 것보다 많이 바꿨어요(바꾼 토큰 ${String(distance)}개, 기준 ${String(spec.maxEditDistance)}개). 버그가 있는 곳만 고쳐 보세요.`,
          });
        }
      }
      return result;
    },

    verify(spec) {
      // The buggy code may fail to compile on purpose, so only the solution's shape is checked.
      return verifyCodeFiles(spec.entry, [['solution', spec.solution]], spec.checks);
    },

    leakFingerprints(spec) {
      return leakSet(solutionKeyLines(spec.solution, spec.buggy));
    },
  };
