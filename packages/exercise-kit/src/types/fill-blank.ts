import {
  buildResult,
  codeTextSchema,
  leakSet,
  localIdSchema,
  misconceptionIdSchema,
  normalizeBlankText,
  uniqueIds,
  unquoteLiteral,
  type ExerciseTypeDef,
  type FeedbackItem,
  type VerifyIssue,
} from '@proginone/exercise-core';
import { z } from 'zod';
import {
  buildCodePlan,
  codeCheckSchema,
  goIdentifierSchema,
  gradeCode,
  publicCheckSchema,
  redactChecks,
  refineCodeChecks,
  verifyCodeFiles,
} from '../code-checks.ts';
import type { GoRun, GoRunPlan } from '../run-contract.ts';

// fill_blank for Go (G-005, the JavaScript type's spec in Go): `{{blank:id}}` places in Go code.
// `text` compares each blank with its accepted answers; `code` runs the filled-in program with
// the code checks, so equivalent answers (`b + a` for `a + b`) pass.

const VERSION = 1;

export const BLANK_ANSWER_MAX_LENGTH = 500;
const PLACEHOLDER = /\{\{blank:([a-z0-9][a-z0-9_-]{0,47})\}\}/g;
/** Rejects the classic catastrophic-backtracking shape `(…+…)+` in author regexes. */
const NESTED_QUANTIFIER = /\((?:[^()\\]|\\.)*[+*}](?:[^()\\]|\\.)*\)[+*{]/;

function isSafeRegex(source: string): boolean {
  if (NESTED_QUANTIFIER.test(source)) return false;
  try {
    new RegExp(source, 'u');
    return true;
  } catch {
    return false;
  }
}

const blankSchema = z.object({
  id: localIdSchema,
  /**
   * Accepted answers (answer key). In code mode the first one is the reference fill that
   * content:check:run runs against the checks.
   */
  accept: z.array(z.string().max(BLANK_ANSWER_MAX_LENGTH)).max(50).default([]),
  /** Optional regex matched against the whole normalized answer (text mode, answer key). */
  acceptRegex: z
    .string()
    .max(200)
    .nullish()
    .refine(
      (src) => src === null || src === undefined || isSafeRegex(src),
      'acceptRegex must compile and avoid nested quantifiers',
    ),
  caseSensitive: z.boolean().default(true),
  /** Input width hint in characters. */
  width: z.int().min(1).max(80).optional(),
  /** Specific wrong answer → misconception (answer key). */
  misconceptionMap: z
    .record(z.string().max(BLANK_ANSWER_MAX_LENGTH), misconceptionIdSchema)
    .optional(),
});
export type FillBlankBlank = z.infer<typeof blankSchema>;

export const fillBlankSpecSchema = z
  .object({
    /** `text`: compare each blank; `code`: run the filled-in Go code against `checks`. */
    mode: z.enum(['text', 'code']).default('text'),
    template: codeTextSchema.min(1),
    blanks: z.array(blankSchema).min(1).max(50),
    /** code mode: the function `call` checks invoke. */
    entry: goIdentifierSchema.optional(),
    /** code mode: checks run on the filled-in code. */
    checks: z.array(codeCheckSchema).min(1).max(30).optional(),
  })
  .superRefine((spec, ctx) => {
    uniqueIds(
      spec.blanks.map((b) => b.id),
      ctx,
      ['blanks'],
      'blank',
    );
    const placeholders = [...spec.template.matchAll(PLACEHOLDER)].map((m) => m[1] ?? '');
    const ids = new Set(spec.blanks.map((b) => b.id));
    for (const id of placeholders) {
      if (!ids.has(id)) {
        ctx.addIssue({
          code: 'custom',
          message: `no blank for {{blank:${id}}}`,
          path: ['template'],
        });
      }
    }
    for (const id of ids) {
      if (placeholders.filter((p) => p === id).length !== 1) {
        ctx.addIssue({
          code: 'custom',
          message: `blank ${id} must appear exactly once`,
          path: ['template'],
        });
      }
    }
    if (spec.mode === 'code') {
      if (!spec.checks) {
        ctx.addIssue({ code: 'custom', message: 'code mode needs checks', path: ['checks'] });
      } else {
        refineCodeChecks(spec.entry, spec.checks, ctx);
      }
    } else if (spec.checks || spec.entry !== undefined) {
      ctx.addIssue({
        code: 'custom',
        message: 'text mode has no checks or entry',
        path: ['checks'],
      });
    }
    spec.blanks.forEach((blank, index) => {
      const missing =
        spec.mode === 'code'
          ? blank.accept.length === 0
          : blank.accept.length === 0 && (blank.acceptRegex ?? null) === null;
      if (missing) {
        ctx.addIssue({
          code: 'custom',
          message:
            spec.mode === 'code'
              ? 'code blank needs accept (the first is the reference fill)'
              : 'text blank needs accept or acceptRegex',
          path: ['blanks', index],
        });
      }
    });
  });
export type FillBlankSpec = z.infer<typeof fillBlankSpecSchema>;

export const fillBlankPublicSpecSchema = z.object({
  mode: z.enum(['text', 'code']),
  template: z.string(),
  blanks: z.array(z.object({ id: localIdSchema, width: z.int().optional() })),
  entry: z.string().optional(),
  checks: z.array(publicCheckSchema).optional(),
});
export type FillBlankPublicSpec = z.infer<typeof fillBlankPublicSpecSchema>;

export const fillBlankAnswerSchema = z.object({
  blanks: z
    .record(z.string().max(64), z.string().max(BLANK_ANSWER_MAX_LENGTH))
    .refine((record) => Object.keys(record).length <= 50, 'too many blanks'),
});
export type FillBlankAnswer = z.infer<typeof fillBlankAnswerSchema>;

/** Reads one blank's answer; own properties only (the record comes from untrusted JSON). */
export function blankAnswer(answer: FillBlankAnswer, id: string): string {
  return Object.hasOwn(answer.blanks, id) ? (answer.blanks[id] ?? '') : '';
}

/** Text-mode comparison of one blank (the JavaScript normalization rules). */
export function blankMatches(blank: FillBlankBlank, raw: string): boolean {
  const answer = normalizeBlankText(raw, blank.caseSensitive);
  if (answer === '') return false;
  const answerInner = unquoteLiteral(answer);
  for (const accepted of blank.accept) {
    const expected = normalizeBlankText(accepted, blank.caseSensitive);
    if (expected === answer) return true;
    const expectedInner = unquoteLiteral(expected);
    if (expectedInner !== null && answerInner !== null && expectedInner === answerInner)
      return true;
  }
  if (blank.acceptRegex !== null && blank.acceptRegex !== undefined) {
    return new RegExp(`^(?:${blank.acceptRegex})$`, blank.caseSensitive ? 'u' : 'iu').test(answer);
  }
  return false;
}

/**
 * The template with every placeholder replaced by the learner's text. One pass, so an answer
 * containing `{{blank:x}}` is inserted literally and never expanded.
 */
export function fillTemplate(template: string, answer: FillBlankAnswer): string {
  return template.replace(PLACEHOLDER, (_, id: string) => blankAnswer(answer, id));
}

/** The template filled with each blank's first accepted answer (content verification). */
export function referenceFill(spec: {
  blanks: readonly { id: string; accept: readonly string[] }[];
}): FillBlankAnswer {
  return { blanks: Object.fromEntries(spec.blanks.map((b) => [b.id, b.accept[0] ?? ''])) };
}

/** Misconception for a specific wrong answer, compared after the same normalization. */
export function blankMisconception(blank: FillBlankBlank, raw: string): string | undefined {
  if (!blank.misconceptionMap) return undefined;
  const answer = normalizeBlankText(raw, blank.caseSensitive);
  for (const [key, misconception] of Object.entries(blank.misconceptionMap)) {
    if (normalizeBlankText(key, blank.caseSensitive) === answer) return misconception;
  }
  return undefined;
}

export const fillBlank: ExerciseTypeDef<
  FillBlankSpec,
  FillBlankPublicSpec,
  FillBlankAnswer,
  GoRun,
  GoRunPlan
> = {
  id: 'fill_blank',
  version: VERSION,
  category: 'recall',
  specSchema: fillBlankSpecSchema,
  publicSpecSchema: fillBlankPublicSpecSchema,
  answerSchema: fillBlankAnswerSchema,
  requiresRun: (spec) => spec.mode === 'code',

  redact(spec) {
    return {
      mode: spec.mode,
      template: spec.template,
      blanks: spec.blanks.map((b) =>
        b.width === undefined ? { id: b.id } : { id: b.id, width: b.width },
      ),
      ...(spec.mode === 'code'
        ? {
            ...(spec.entry === undefined ? {} : { entry: spec.entry }),
            checks: redactChecks(spec.entry, spec.checks ?? []),
          }
        : {}),
    };
  },

  buildRunPlan(spec, answer, options) {
    return buildCodePlan(
      spec.entry,
      spec.checks ?? [],
      fillTemplate(spec.template, answer),
      options.purpose,
    );
  },

  grade({ spec, answer, run }) {
    if (spec.mode === 'code') {
      const { allPassed, ...result } = gradeCode({
        typeId: 'fill_blank',
        version: VERSION,
        entry: spec.entry,
        checks: spec.checks ?? [],
        run,
      });
      if (!allPassed && result.engineApplicable) {
        const extra = spec.blanks
          .map((b) => blankMisconception(b, blankAnswer(answer, b.id)))
          .filter((m): m is string => m !== undefined);
        result.misconceptionIds = [...new Set([...result.misconceptionIds, ...extra])];
      }
      return result;
    }
    const feedback: FeedbackItem[] = [];
    const misconceptions: (string | undefined)[] = [];
    let matched = 0;
    for (const blank of spec.blanks) {
      const raw = blankAnswer(answer, blank.id);
      if (blankMatches(blank, raw)) {
        matched++;
        feedback.push({
          level: 'success',
          code: 'BLANK_CORRECT',
          message: '맞았어요.',
          target: blank.id,
        });
      } else {
        const empty = raw.trim() === '';
        feedback.push({
          level: 'error',
          code: empty ? 'BLANK_EMPTY' : 'BLANK_WRONG',
          message: empty ? '빈칸이 비어 있어요.' : '이 빈칸의 답이 맞지 않아요.',
          target: blank.id,
        });
        misconceptions.push(blankMisconception(blank, raw));
      }
    }
    return buildResult({
      typeId: 'fill_blank',
      version: VERSION,
      correct: matched === spec.blanks.length,
      score: matched / spec.blanks.length,
      feedback,
      misconceptionIds: misconceptions,
    });
  },

  verify(spec) {
    const issues: VerifyIssue[] =
      spec.mode === 'code'
        ? verifyCodeFiles(
            spec.entry,
            [['template', fillTemplate(spec.template, referenceFill(spec))]],
            spec.checks ?? [],
          )
        : [];
    for (const blank of spec.blanks) {
      for (const key of Object.keys(blank.misconceptionMap ?? {})) {
        if (blankMatches(blank, key)) {
          issues.push({
            severity: 'error',
            code: 'BLANK_MISCONCEPTION_IS_ACCEPTED',
            message: `오개념 답 "${key}"이(가) 정답으로도 인정됩니다.`,
            path: `blanks.${blank.id}.misconceptionMap`,
          });
        }
      }
    }
    return issues;
  },

  leakFingerprints(spec) {
    return leakSet(spec.blanks.flatMap((b) => b.accept));
  },
};
