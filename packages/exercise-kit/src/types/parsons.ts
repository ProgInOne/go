import {
  buildResult,
  createRng,
  leakSet,
  localIdSchema,
  misconceptionIdSchema,
  normalizeLeakText,
  seedFromString,
  uniqueIds,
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

// parsons for Go (G-006, the JavaScript type's spec in Go): the learner puts shuffled lines of a
// program in order. Indentation is not graded: braces make Go's blocks and gofmt its indentation,
// so the learner picks only the order and the code is indented by brace depth. Without `checks`
// the order is graded (longest common subsequence against the correct order and alternatives);
// with them the server runs the assembled program and any working order passes.

const VERSION = 1;

const codeLineSchema = z
  .string()
  .min(1)
  .max(500)
  .refine((code) => !code.includes('\n'), 'a block is one line of code')
  .refine((code) => code.trim() !== '', 'a block cannot be blank');

const lineSchema = z.object({ id: localIdSchema, code: codeLineSchema });

const distractorSchema = z.object({
  id: localIdSchema,
  code: codeLineSchema,
  /** Misconception suggested by using this block (answer key). */
  misconception: misconceptionIdSchema.optional(),
  /**
   * The line this block is a wrong version of (answer key). With `checks`, content:check:run
   * substitutes it there and expects a check to fail.
   */
  replaces: localIdSchema.optional(),
});

export const parsonsSpecSchema = z
  .object({
    /** The program's lines in the correct order (the order is the answer key). */
    lines: z.array(lineSchema).min(2).max(40),
    /** Blocks that belong nowhere (answer key: which blocks they are). */
    distractors: z.array(distractorSchema).max(10).default([]),
    /** Other accepted orders: each lists every line ID exactly once. */
    alternatives: z.array(z.array(localIdSchema)).max(10).default([]),
    /** With checks: the function `call` checks invoke. */
    entry: goIdentifierSchema.optional(),
    /** When present, the assembled program is run and these checks decide. */
    checks: z.array(codeCheckSchema).min(1).max(30).optional(),
  })
  .superRefine((spec, ctx) => {
    const lineIds = spec.lines.map((l) => l.id);
    uniqueIds([...lineIds, ...spec.distractors.map((d) => d.id)], ctx, [], 'block');
    const publicIds = [...spec.lines, ...spec.distractors].map((b) => parsonsPublicId(b.id));
    if (new Set(publicIds).size !== publicIds.length) {
      ctx.addIssue({ code: 'custom', message: 'block ids collide; rename one', path: ['lines'] });
    }
    const sorted = [...lineIds].sort().join('\n');
    spec.alternatives.forEach((order, index) => {
      if ([...order].sort().join('\n') !== sorted) {
        ctx.addIssue({
          code: 'custom',
          message: 'an alternative must list every line id exactly once',
          path: ['alternatives', index],
        });
      }
    });
    spec.distractors.forEach((d, index) => {
      if (d.replaces !== undefined && !lineIds.includes(d.replaces)) {
        ctx.addIssue({
          code: 'custom',
          message: `replaces must be a line id: ${d.replaces}`,
          path: ['distractors', index, 'replaces'],
        });
      }
    });
    if (spec.checks) refineCodeChecks(spec.entry, spec.checks, ctx);
    else if (spec.entry !== undefined) {
      ctx.addIssue({ code: 'custom', message: 'entry needs checks', path: ['entry'] });
    }
  });
export type ParsonsSpec = z.infer<typeof parsonsSpecSchema>;

export const parsonsPublicSpecSchema = z.object({
  /** Lines and distractors, shuffled, with opaque IDs. Never in the correct order. */
  blocks: z.array(z.object({ id: z.string().max(64), code: z.string() })),
  entry: z.string().optional(),
  checks: z.array(publicCheckSchema).optional(),
});
export type ParsonsPublicSpec = z.infer<typeof parsonsPublicSpecSchema>;

export const parsonsAnswerSchema = z.object({
  /** Public block IDs in the learner's order; blocks left out are not used. */
  order: z.array(z.string().max(64)).max(60),
});
export type ParsonsAnswer = z.infer<typeof parsonsAnswerSchema>;

/**
 * Public block ID for an authored line/distractor ID. Authored IDs often encode the answer
 * (`l1`…`l7`, `d1`), so the client only ever sees a stable hash of them (JS function).
 */
export function parsonsPublicId(authoredId: string): string {
  const hash = seedFromString(`parsons-block:${authoredId}`) & 0xffffffffffn;
  return `b${hash.toString(36).padStart(8, '0')}`;
}

/**
 * Lines indented by brace depth with tabs, the way gofmt indents blocks: a line starting with a
 * closing `}` or `)` goes one level out, a line ending with an opening `{` or `(` opens one.
 * Shared with the web app, which shows the learner's order this way.
 */
export function indentGoLines(lines: readonly string[]): string[] {
  let depth = 0;
  return lines.map((raw) => {
    const code = raw.trim();
    if (/^[})]/.test(code)) depth = Math.max(0, depth - 1);
    // `case`/`default` labels sit one level out from their bodies, as gofmt puts them.
    const label = /^(case\b.*|default):$/.test(code) ? 1 : 0;
    const line = '\t'.repeat(Math.max(0, depth - label)) + code;
    if (/[{(]$/.test(code)) depth += 1;
    return line;
  });
}

interface Block {
  id: string;
  publicId: string;
  code: string;
  /** Key for comparing positions: blocks with the same code are interchangeable. */
  key: string;
  distractor: boolean;
  misconception?: string;
}

function blocksOf(spec: ParsonsSpec): Map<string, Block> {
  const blocks = new Map<string, Block>();
  for (const line of spec.lines) {
    const publicId = parsonsPublicId(line.id);
    const key = line.code.trim();
    blocks.set(publicId, { id: line.id, publicId, code: key, key, distractor: false });
  }
  for (const d of spec.distractors) {
    const publicId = parsonsPublicId(d.id);
    const key = d.code.trim();
    const block: Block = { id: d.id, publicId, code: key, key, distractor: true };
    if (d.misconception !== undefined) block.misconception = d.misconception;
    blocks.set(publicId, block);
  }
  return blocks;
}

/** The learner's program from an answer: known blocks in order, indented by brace depth. */
export function assembleParsons(spec: ParsonsSpec, answer: ParsonsAnswer): string {
  const blocks = blocksOf(spec);
  const lines = answer.order.flatMap((id) => {
    const block = blocks.get(id);
    return block ? [block.code] : [];
  });
  return `${indentGoLines(lines).join('\n')}\n`;
}

/** The correct program (or an alternative order) as an answer of public IDs. */
export function parsonsReferenceAnswer(
  spec: ParsonsSpec,
  order: readonly string[] = spec.lines.map((l) => l.id),
): ParsonsAnswer {
  return { order: order.map((id) => parsonsPublicId(id)) };
}

/** Longest common subsequence of two key lists: matched index pairs, in order. */
function lcsPairs(a: readonly string[], b: readonly string[]): [number, number][] {
  const cols = b.length + 1;
  const table = new Array<number>((a.length + 1) * cols).fill(0);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i * cols + j] =
        a[i] === b[j]
          ? (table[(i + 1) * cols + j + 1] ?? 0) + 1
          : Math.max(table[(i + 1) * cols + j] ?? 0, table[i * cols + j + 1] ?? 0);
    }
  }
  const pairs: [number, number][] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if ((table[(i + 1) * cols + j] ?? 0) >= (table[i * cols + j + 1] ?? 0)) i++;
    else j++;
  }
  return pairs;
}

const blockTarget = (publicId: string) => `block:${publicId}`;

export const parsons: ExerciseTypeDef<
  ParsonsSpec,
  ParsonsPublicSpec,
  ParsonsAnswer,
  GoRun,
  GoRunPlan
> = {
  id: 'parsons',
  version: VERSION,
  category: 'recall',
  specSchema: parsonsSpecSchema,
  publicSpecSchema: parsonsPublicSpecSchema,
  answerSchema: parsonsAnswerSchema,
  requiresRun: (spec) => spec.checks !== undefined,

  redact(spec, options = {}) {
    const blocks = [...spec.lines, ...spec.distractors].map((b) => ({
      id: parsonsPublicId(b.id),
      code: b.code.trim(),
    }));
    // Always shuffled (a missing seed must not reveal the order), and never left correct.
    const rng = createRng(seedFromString(`parsons:${options.shuffleSeed ?? ''}`));
    let shuffled = rng.shuffle(blocks);
    const solved = spec.lines.map((l) => l.code.trim()).join('\n');
    const prefix = () =>
      shuffled
        .slice(0, spec.lines.length)
        .map((b) => b.code)
        .join('\n');
    if (prefix() === solved && new Set(spec.lines.map((l) => l.code.trim())).size > 1) {
      shuffled = [...shuffled.slice(1), ...shuffled.slice(0, 1)];
    }
    const out: ParsonsPublicSpec = { blocks: shuffled };
    if (spec.checks) {
      if (spec.entry !== undefined) out.entry = spec.entry;
      out.checks = redactChecks(spec.entry, spec.checks);
    }
    return out;
  },

  buildRunPlan(spec, answer, options) {
    return buildCodePlan(
      spec.entry,
      spec.checks ?? [],
      assembleParsons(spec, answer),
      options.purpose,
    );
  },

  grade({ spec, answer, run }) {
    const blocks = blocksOf(spec);
    const used = answer.order.flatMap((id) => {
      const block = blocks.get(id);
      return block ? [block] : [];
    });
    const unknown = used.length !== answer.order.length;
    const distractorMisconceptions = used
      .filter((b) => b.distractor)
      .map((b) => b.misconception)
      .filter((m) => m !== undefined);

    if (spec.checks) {
      const { allPassed, ...result } = gradeCode({
        typeId: 'parsons',
        version: VERSION,
        entry: spec.entry,
        checks: spec.checks,
        run,
      });
      if (!allPassed && distractorMisconceptions.length > 0) {
        result.misconceptionIds = [
          ...new Set([...result.misconceptionIds, ...distractorMisconceptions]),
        ];
      }
      return result;
    }

    // Order grading: the best of the correct order and the alternatives.
    const keys = used.map((b) => b.key);
    const byId = new Map(spec.lines.map((l) => [l.id, l.code.trim()]));
    const targets = [spec.lines.map((l) => l.id), ...spec.alternatives].map((order) =>
      order.map((id) => byId.get(id) ?? ''),
    );
    let best = { matched: -1, exact: false, total: 1, pairs: [] as [number, number][], t: 0 };
    targets.forEach((target, t) => {
      const pairs = lcsPairs(keys, target);
      const exact = !unknown && keys.length === target.length && pairs.length === target.length;
      if (pairs.length > best.matched || (exact && !best.exact)) {
        best = {
          matched: pairs.length,
          exact,
          total: Math.max(target.length, keys.length),
          pairs,
          t,
        };
      }
    });
    const target = targets[best.t] ?? [];

    const feedback: FeedbackItem[] = [];
    if (best.exact) {
      feedback.push({ level: 'success', code: 'PARSONS_CORRECT', message: '정답이에요.' });
    } else {
      const placed = new Set(best.pairs.map(([i]) => i));
      const missing = target.length - best.pairs.length;
      const misplaced = used.filter((b, i) => !placed.has(i) && !b.distractor).length;
      if (unknown) {
        feedback.push({
          level: 'error',
          code: 'PARSONS_UNKNOWN_BLOCK',
          message: '문제에 없는 조각이 있어요.',
        });
      }
      if (used.some((b) => b.distractor)) {
        feedback.push({
          level: 'error',
          code: 'PARSONS_DISTRACTOR',
          message: '필요 없는 줄이 들어 있어요.',
        });
      }
      if (misplaced > 0) {
        feedback.push({
          level: 'error',
          code: 'PARSONS_ORDER',
          message: '순서가 맞지 않는 줄이 있어요.',
        });
      }
      if (missing > misplaced) {
        feedback.push({ level: 'error', code: 'PARSONS_MISSING', message: '빠진 줄이 있어요.' });
      }
      // Lines in the right relative order are marked; the correct positions are never told.
      for (const [i] of best.pairs) {
        const b = used[i];
        if (!b) continue;
        feedback.push({
          level: 'success',
          code: 'PARSONS_IN_PLACE',
          message: '제자리에 있어요.',
          target: blockTarget(b.publicId),
        });
      }
    }
    return buildResult({
      typeId: 'parsons',
      version: VERSION,
      correct: best.exact,
      score: best.total === 0 ? 0 : Math.max(0, best.matched) / best.total,
      feedback,
      misconceptionIds: best.exact ? [] : distractorMisconceptions,
    });
  },

  leakFingerprints(spec) {
    // Single blocks are public; the answer is their order, so fingerprint sequences.
    const lines = spec.lines.map((l) => normalizeLeakText(l.code)).filter((l) => l !== '');
    const pairs = lines
      .slice(1)
      .map((line, i) => `${lines[i] ?? ''} ${line}`)
      .filter((pair) => pair.length >= 12);
    return leakSet([lines.join(' '), ...pairs]);
  },

  verify(spec) {
    const issues: VerifyIssue[] = spec.checks
      ? verifyCodeFiles(
          spec.entry,
          [['정답 순서의 코드', assembleParsons(spec, parsonsReferenceAnswer(spec))]],
          spec.checks,
        )
      : [];
    const lineKeys = new Set(spec.lines.map((l) => l.code.trim()));
    spec.distractors.forEach((d, index) => {
      if (lineKeys.has(d.code.trim())) {
        issues.push({
          severity: 'error',
          code: 'PARSONS_DISTRACTOR_IS_LINE',
          message: '방해 줄이 정답 줄과 같은 코드라 구별할 수 없습니다.',
          path: `distractors.${String(index)}.code`,
        });
      }
    });
    if (spec.checks && spec.alternatives.length > 0) {
      issues.push({
        severity: 'warning',
        code: 'PARSONS_ALTERNATIVES_WITH_CHECKS',
        message:
          'checks가 있으면 동작이 같은 다른 순서는 자동으로 정답입니다. alternatives는 실행 검증에만 쓰입니다.',
        path: 'alternatives',
      });
    }
    return issues;
  },
};
