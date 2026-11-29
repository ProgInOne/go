import {
  assembleParsons,
  parsonsReferenceAnswer,
  type FillBlankSpec,
  type FindBugLineSpec,
  type FixBugSpec,
  type ImplementFunctionSpec,
  type ParsonsSpec,
  type PredictOutputSpec,
} from '@proginone/exercise-kit';
import type { SolutionView } from '@proginone/shared';

/** The file name the editor shows for Go code (one file, package main). */
const GO_FILE = 'main.go';

/**
 * "정답 보기" for the Go exercise types (server-kit handles the common choice types). Gets a
 * validated spec; hidden checks, accepted alternatives and misconception maps are never part of
 * the view. `undefined` for a type it does not know.
 */
export function goSolutionView(typeId: string, spec: unknown): SolutionView | undefined {
  switch (typeId) {
    case 'predict_output': {
      const s = spec as PredictOutputSpec;
      const expected = s.expected;
      if (!expected) return { kind: 'none' };
      if (expected.kind === 'output') return { kind: 'console', lines: expected.lines };
      return choiceView(s, expected.choiceId);
    }
    case 'fill_blank': {
      const s = spec as FillBlankSpec;
      return {
        kind: 'blanks',
        blanks: s.blanks.map((b) => ({ id: b.id, answer: b.accept[0] ?? null })),
      };
    }
    case 'find_bug_line': {
      const s = spec as FindBugLineSpec;
      const cause = s.causeOptions?.find((c) => c.correct)?.text;
      const lines = `${s.bugLines.join(', ')}번 줄이에요.`;
      return { kind: 'text', text: cause ? `${lines} 이유: ${cause}` : lines };
    }
    case 'parsons': {
      const s = spec as ParsonsSpec;
      return codeView(assembleParsons(s, parsonsReferenceAnswer(s)));
    }
    case 'implement_function':
      return codeView((spec as ImplementFunctionSpec).solution);
    case 'fix_bug':
      return codeView((spec as FixBugSpec).solution);
    default:
      return undefined;
  }
}

/**
 * The learner's stored answer in the `SolutionView` shape ("내 답"), for the Go types. Texts come
 * from the validated spec (they were shown to the learner); the answer is untrusted JSON, and
 * one that no longer has the expected shape shows as `none`.
 */
export function goAnswerView(
  typeId: string,
  spec: unknown,
  answer: unknown,
): SolutionView | undefined {
  const a = (typeof answer === 'object' && answer !== null ? answer : {}) as Record<
    string,
    unknown
  >;
  switch (typeId) {
    case 'predict_output': {
      if (typeof a['output'] === 'string')
        return { kind: 'console', lines: a['output'].split('\n') };
      if (typeof a['choiceId'] === 'string')
        return choiceView(spec as PredictOutputSpec, a['choiceId']);
      return { kind: 'none' };
    }
    case 'fill_blank': {
      const s = spec as FillBlankSpec;
      const raw = a['blanks'];
      const blanks = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<
        string,
        unknown
      >;
      return {
        kind: 'blanks',
        blanks: s.blanks.map((b) => {
          const value = Object.hasOwn(blanks, b.id) ? blanks[b.id] : undefined;
          return { id: b.id, answer: typeof value === 'string' ? value : null };
        }),
      };
    }
    case 'find_bug_line': {
      const s = spec as FindBugLineSpec;
      if (typeof a['line'] !== 'number') return { kind: 'none' };
      const cause = s.causeOptions?.find((c) => c.id === a['causeId'])?.text;
      const line = `${String(a['line'])}번 줄이라고 답했어요.`;
      return { kind: 'text', text: cause ? `${line} 이유: ${cause}` : line };
    }
    case 'parsons': {
      const order = a['order'];
      if (!Array.isArray(order)) return { kind: 'none' };
      const ids = order.filter((id): id is string => typeof id === 'string');
      return codeView(assembleParsons(spec as ParsonsSpec, { order: ids }));
    }
    case 'implement_function':
    case 'fix_bug':
      return typeof a['code'] === 'string' ? codeView(a['code']) : { kind: 'none' };
    default:
      return undefined;
  }
}

function choiceView(spec: PredictOutputSpec, choiceId: string): SolutionView {
  const text = (spec.choices ?? []).find((c) => c.id === choiceId)?.text ?? '';
  return { kind: 'choice', choiceId, text };
}

function codeView(content: string): SolutionView {
  return { kind: 'files', files: [{ path: GO_FILE, content }] };
}
