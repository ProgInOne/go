import { codeTextSchema, leakSet, type ExerciseTypeDef } from '@proginone/exercise-core';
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

// implement_function for Go (G-002, G-003). With `entry` the learner writes that function and
// `call` checks invoke it through a generated harness; without it the learner writes a whole
// program checked by its output (JS D-028). The server runs the plan and grades
// (code-checks.ts).

const VERSION = 1;

export const implementFunctionSpecSchema = z
  .object({
    /** What the editor starts with (`package main` and, for `entry`, the function's signature). */
    starter: codeTextSchema.min(1),
    /** Reference solution (answer key); content:check:run checks that it passes. */
    solution: codeTextSchema.min(1),
    /** The function `call` checks invoke. Without it the learner writes a program. */
    entry: goIdentifierSchema.optional(),
    checks: z.array(codeCheckSchema).min(1).max(30),
  })
  .superRefine((spec, ctx) => {
    refineCodeChecks(spec.entry, spec.checks, ctx);
  });
export type ImplementFunctionSpec = z.infer<typeof implementFunctionSpecSchema>;

export const implementFunctionPublicSpecSchema = z.object({
  starter: z.string(),
  entry: z.string().optional(),
  checks: z.array(publicCheckSchema),
});
export type ImplementFunctionPublicSpec = z.infer<typeof implementFunctionPublicSpecSchema>;

export const implementFunctionAnswerSchema = codeAnswerSchema;
export type ImplementFunctionAnswer = CodeAnswer;

export const implementFunction: ExerciseTypeDef<
  ImplementFunctionSpec,
  ImplementFunctionPublicSpec,
  ImplementFunctionAnswer,
  GoRun,
  GoRunPlan
> = {
  id: 'implement_function',
  version: VERSION,
  category: 'production',
  specSchema: implementFunctionSpecSchema,
  publicSpecSchema: implementFunctionPublicSpecSchema,
  answerSchema: implementFunctionAnswerSchema,
  requiresRun: () => true,
  writing: () => true,

  redact(spec) {
    return {
      starter: spec.starter,
      checks: redactChecks(spec.entry, spec.checks),
      ...(spec.entry === undefined ? {} : { entry: spec.entry }),
    };
  },

  buildRunPlan(spec, answer, options) {
    return buildCodePlan(spec.entry, spec.checks, answer.code, options.purpose);
  },

  grade({ spec, run }) {
    const { allPassed: _all, ...result } = gradeCode({
      typeId: 'implement_function',
      version: VERSION,
      entry: spec.entry,
      checks: spec.checks,
      run,
    });
    return result;
  },

  verify(spec) {
    return verifyCodeFiles(
      spec.entry,
      [
        ['starter', spec.starter],
        ['solution', spec.solution],
      ],
      spec.checks,
    );
  },

  leakFingerprints(spec) {
    return leakSet(solutionKeyLines(spec.solution, spec.starter));
  },
};
