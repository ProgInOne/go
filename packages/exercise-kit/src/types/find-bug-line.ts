import {
  buildResult,
  codeTextSchema,
  createRng,
  displayTextSchema,
  leakSet,
  localIdSchema,
  misconceptionIdSchema,
  normalizeOutputLines,
  seedFromString,
  uniqueIds,
  type ExerciseTypeDef,
  type FeedbackItem,
  type VerifyIssue,
} from '@proginone/exercise-core';
import { z } from 'zod';

// find_bug_line for Go (G-006, the JavaScript type's spec in Go): the learner reads a program that
// runs but misbehaves, with its symptom, and picks the line causing it (and, optionally, why).
// The code is never run for the learner: a panic trace names the line. The symptom is a runtime
// one (a compile error names the line too); content:check:run runs the buggy and fixed programs.

const VERSION = 1;

/** Score when the line is right but the required cause is wrong or missing (JS value). */
export const FIND_BUG_LINE_ONLY_SCORE = 0.5;
export const FIND_BUG_MAX_LINES = 200;

const lineNumberSchema = z.int().min(1).max(FIND_BUG_MAX_LINES);

/**
 * What the buggy program observably does (verification only, never shown): it prints exactly
 * these lines and exits normally, panics with a message containing `panic`, or exits with `exit`.
 */
export const symptomCheckSchema = z.union([
  z.strictObject({ stdout: z.array(z.string().max(2_000)).max(100) }),
  z.strictObject({ panic: z.string().min(1).max(500) }),
  z.strictObject({ exit: z.int().min(1).max(125) }),
]);
export type SymptomCheck = z.infer<typeof symptomCheckSchema>;

const causeSchema = z.object({
  id: localIdSchema,
  text: displayTextSchema,
  /** Answer key: exactly one cause is correct. */
  correct: z.boolean().default(false),
  /** Misconception suggested by choosing this cause (answer key). */
  misconception: misconceptionIdSchema.optional(),
});

export const findBugLineSpecSchema = z
  .object({
    /** The buggy `package main` program, shown read-only with line numbers (gofmt-formatted). */
    code: codeTextSchema.min(1),
    /** Standard input both programs read in the content check. */
    stdin: z.string().max(10_000).optional(),
    /** Answer key: the line(s) causing the symptom (1-based). */
    bugLines: z.array(lineNumberSchema).min(1).max(10),
    /** Answer key: other lines also accepted as the cause (e.g. where the fix could go). */
    acceptLines: z.array(lineNumberSchema).max(10).default([]),
    /** Shown to the learner: what goes wrong, without saying where. */
    symptom: displayTextSchema,
    /** What the buggy code observably does (verification, server only). */
    symptomCheck: symptomCheckSchema,
    /** A corrected program (answer key): must exit normally without the symptom. */
    fixedCode: codeTextSchema.min(1),
    /** Optional second step: why that line is wrong. */
    causeOptions: z.array(causeSchema).min(2).max(5).optional(),
    shuffle: z.boolean().default(true),
  })
  .superRefine((spec, ctx) => {
    const count = lineCount(spec.code);
    for (const key of ['bugLines', 'acceptLines'] as const) {
      spec[key].forEach((line, index) => {
        if (line > count) {
          ctx.addIssue({
            code: 'custom',
            message: `line ${String(line)} is past the end of the code (${String(count)} lines)`,
            path: [key, index],
          });
        }
      });
    }
    if (spec.causeOptions) {
      uniqueIds(
        spec.causeOptions.map((c) => c.id),
        ctx,
        ['causeOptions'],
        'cause',
      );
      if (spec.causeOptions.filter((c) => c.correct).length !== 1) {
        ctx.addIssue({
          code: 'custom',
          message: 'exactly one cause must be correct',
          path: ['causeOptions'],
        });
      }
    }
  });
export type FindBugLineSpec = z.infer<typeof findBugLineSpecSchema>;

export const findBugLinePublicSpecSchema = z.object({
  code: z.string(),
  symptom: z.string(),
  causeOptions: z.array(z.object({ id: localIdSchema, text: z.string() })).optional(),
});
export type FindBugLinePublicSpec = z.infer<typeof findBugLinePublicSpecSchema>;

export const findBugLineAnswerSchema = z.object({
  line: z.int().min(1).max(10_000),
  causeId: z.string().max(64).optional(),
});
export type FindBugLineAnswer = z.infer<typeof findBugLineAnswerSchema>;

/** Lines of code as shown (a final newline adds no line). */
function lineCount(code: string): number {
  return code.replace(/\n$/, '').split('\n').length;
}

export const findBugLine: ExerciseTypeDef<
  FindBugLineSpec,
  FindBugLinePublicSpec,
  FindBugLineAnswer
> = {
  id: 'find_bug_line',
  version: VERSION,
  category: 'recall',
  specSchema: findBugLineSpecSchema,
  publicSpecSchema: findBugLinePublicSpecSchema,
  answerSchema: findBugLineAnswerSchema,
  requiresRun: () => false,

  redact(spec, options = {}) {
    const out: FindBugLinePublicSpec = {
      code: spec.code.replace(/\n$/, ''),
      symptom: spec.symptom,
    };
    if (spec.causeOptions) {
      const causes = spec.causeOptions.map(({ id, text }) => ({ id, text }));
      out.causeOptions =
        spec.shuffle && options.shuffleSeed !== undefined
          ? createRng(seedFromString(options.shuffleSeed)).shuffle(causes)
          : causes;
    }
    return out;
  },

  grade({ spec, answer }) {
    const feedback: FeedbackItem[] = [];
    const misconceptions: (string | undefined)[] = [];
    const target = String(answer.line);
    const inRange = answer.line <= lineCount(spec.code);
    const lineRight = spec.bugLines.includes(answer.line) || spec.acceptLines.includes(answer.line);
    let causeRight = true;
    if (spec.causeOptions) {
      const cause =
        answer.causeId === undefined
          ? undefined
          : spec.causeOptions.find((c) => c.id === answer.causeId);
      causeRight = cause?.correct === true;
      if (!causeRight) misconceptions.push(cause?.misconception);
      if (lineRight && !causeRight) {
        feedback.push({
          level: 'error',
          code: cause ? 'FIND_BUG_WRONG_CAUSE' : 'FIND_BUG_NO_CAUSE',
          message: cause
            ? '줄은 맞았지만 원인 설명이 맞지 않아요.'
            : '줄은 맞았지만 원인을 고르지 않았어요.',
        });
      }
    }
    if (!inRange) {
      feedback.push({
        level: 'error',
        code: 'FIND_BUG_LINE_OUT_OF_RANGE',
        message: '코드에 없는 줄이에요.',
      });
    } else if (!lineRight) {
      feedback.push({
        level: 'error',
        code: 'FIND_BUG_WRONG_LINE',
        message: '이 줄은 증상의 원인이 아니에요.',
        target,
      });
    }
    const correct = lineRight && causeRight;
    if (correct) {
      feedback.push({ level: 'success', code: 'FIND_BUG_CORRECT', message: '정답이에요.', target });
    }
    return buildResult({
      typeId: 'find_bug_line',
      version: VERSION,
      correct,
      score: correct ? 1 : lineRight ? FIND_BUG_LINE_ONLY_SCORE : 0,
      feedback,
      misconceptionIds: correct ? [] : misconceptions,
    });
  },

  leakFingerprints(spec) {
    // The bug line itself is public code; the fix and the correct cause are the answer.
    const codeLines = new Set(leakSet(spec.code.split('\n')));
    const fixLines = leakSet(spec.fixedCode.split('\n')).filter(
      (line) => line.length >= 8 && !codeLines.has(line),
    );
    const cause = spec.causeOptions?.find((c) => c.correct)?.text;
    return leakSet([...(cause ? [cause, cause.replace(/`/g, '')] : []), ...fixLines]);
  },

  verify(spec) {
    const issues: VerifyIssue[] = [];
    const lines = spec.code.split('\n');
    spec.bugLines.forEach((line, index) => {
      if ((lines[line - 1] ?? '').trim() === '') {
        issues.push({
          severity: 'error',
          code: 'FIND_BUG_BLANK_LINE',
          message: `${String(line)}번 줄은 빈 줄입니다.`,
          path: `bugLines.${String(index)}`,
        });
      }
    });
    if (spec.fixedCode.trim() === spec.code.trim()) {
      issues.push({
        severity: 'error',
        code: 'FIND_BUG_FIX_UNCHANGED',
        message: 'fixedCode가 버그 코드와 같습니다.',
        path: 'fixedCode',
      });
    }
    const fixed = spec.fixedCode.split('\n');
    if (fixed.length === lines.length) {
      const allowed = new Set([...spec.bugLines, ...spec.acceptLines]);
      const changed = lines.flatMap((line, i) =>
        line.trim() !== (fixed[i] ?? '').trim() ? [i + 1] : [],
      );
      const outside = changed.filter((n) => !allowed.has(n));
      if (outside.length > 0) {
        issues.push({
          severity: 'warning',
          code: 'FIND_BUG_FIX_OUTSIDE_LINES',
          message: `fixedCode가 bugLines·acceptLines 밖의 줄(${outside.join(', ')})을 고칩니다. 원인 줄 지정을 확인하세요.`,
          path: 'bugLines',
        });
      }
    }
    spec.causeOptions?.forEach((cause, index) => {
      if (cause.correct && cause.misconception) {
        issues.push({
          severity: 'error',
          code: 'FIND_BUG_CORRECT_CAUSE_HAS_MISCONCEPTION',
          message: '정답 원인에 오개념을 연결할 수 없습니다.',
          path: `causeOptions.${String(index)}.misconception`,
        });
      }
    });
    return issues;
  },
};

// ── Build-time symptom verification (content:check:run) ──────────────────────

/** How a program ended, reduced to what a symptom check compares. */
export type SymptomRun =
  | { kind: 'compile-error'; output: string }
  | { kind: 'exit'; exitCode: number; stdout: string; stderr: string }
  | { kind: 'panic'; stdout: string; stderr: string }
  | { kind: 'other'; reason: string };

export interface SymptomObservation {
  /** The run shows exactly the authored symptom. */
  shown: boolean;
  /** The program compiled and exited with code 0. */
  clean: boolean;
  /** What the run did, for author messages (Korean). */
  summary: string;
}

/** Compares a run of the buggy or fixed program with the authored symptom. */
export function observeSymptom(check: SymptomCheck, run: SymptomRun): SymptomObservation {
  if (run.kind === 'compile-error') {
    return {
      shown: false,
      clean: false,
      summary: `컴파일 오류(${run.output.split('\n')[0] ?? ''})`,
    };
  }
  if (run.kind === 'other') return { shown: false, clean: false, summary: run.reason };
  const lines = normalizeOutputLines(run.stdout);
  const printed = lines.length === 0 ? '출력 없음' : `출력 ${lines.join(' ⏎ ')}`;
  if (run.kind === 'panic') {
    const message = run.stderr.split('\n').find((l) => l.startsWith('panic: ')) ?? 'panic';
    return {
      shown: 'panic' in check && run.stderr.includes(check.panic),
      clean: false,
      summary: `${printed}, ${message}`,
    };
  }
  const clean = run.exitCode === 0;
  const summary = clean ? printed : `${printed}, 종료 코드 ${String(run.exitCode)}`;
  let shown = false;
  if ('stdout' in check) {
    const want = normalizeOutputLines(check.stdout.join('\n'));
    shown = clean && want.length === lines.length && want.every((l, i) => l === lines[i]);
  } else if ('exit' in check) shown = run.exitCode === check.exit;
  return { shown, clean, summary };
}
