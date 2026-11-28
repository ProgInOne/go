import {
  buildResult,
  localIdSchema,
  normalizeOutputLines,
  uniqueIds,
  type CheckResult,
  type FeedbackItem,
  type GradeResult,
  type RunOutcome,
  type VerifyIssue,
} from '@proginone/exercise-core';
import { z } from 'zod';
import {
  MARKER_PLACEHOLDER,
  MAX_PLANNED_RUNS,
  type GoRanProgram,
  type GoRun,
  type GoRunPlan,
} from './run-contract.ts';
import { judgeSource, sourceRuleSchema } from './source.ts';

// Checks of the Go code exercise types (implement_function, fix_bug, fill_blank code mode;
// G-003, G-004, G-005): their schemas, the run plan, the call harness and grading on the run the
// server made. With `entry` the learner's code is called through the harness; without it the
// learner's code is a whole program.

export const CODE_ANSWER_MAX_LENGTH = 64 * 1024;
export const LEARNER_FILE = 'main.go';
export const HARNESS_FILE = 'zz_harness.go';

export const goIdentifierSchema = z.string().regex(/^[A-Za-z_][A-Za-z0-9_]{0,63}$/);
/** One Go expression on one line, e.g. `3`, `"go"`, `[]int{1, 2}`, `nil`. */
const goExpressionSchema = z
  .string()
  .min(1)
  .max(500)
  .regex(/^[^\n\r]*$/, 'one line');

const callCheckSchema = z.object({
  id: localIdSchema,
  kind: z.literal('call'),
  args: z.array(goExpressionSchema).max(8),
  /** One expected value per result, in order (an `error` result is often `nil`). */
  want: z.array(goExpressionSchema).min(1).max(4),
  description: z.string().max(300).optional(),
  hidden: z.boolean().default(false),
});

const stdoutCheckSchema = z.object({
  id: localIdSchema,
  kind: z.literal('stdout'),
  /** `exact`: the whole output, line by line (trailing spaces and blank lines ignored). */
  match: z.enum(['exact', 'contains']).default('exact'),
  text: z.string().max(10_000),
  stdin: z.string().max(10_000).optional(),
  description: z.string().max(300).optional(),
  hidden: z.boolean().default(false),
});

/**
 * What the code must (`require`) and must not (`forbid`) contain (G-004), judged on the Go
 * analyzer's facts. Always visible: it is a requirement, not a hidden test.
 */
const sourceCheckSchema = z
  .object({
    id: localIdSchema,
    kind: z.literal('source'),
    require: z.array(sourceRuleSchema).max(20).default([]),
    forbid: z.array(sourceRuleSchema).max(20).default([]),
    /** What the learner reads, e.g. "`:=`로 만든 뒤 `=`로 값을 바꿈". */
    description: z.string().min(1).max(300),
    hidden: z.literal(false).default(false),
  })
  .refine((c) => c.require.length + c.forbid.length > 0, 'a source check needs a rule');

/** The code compiles (G-005), e.g. for "fix the compile error" exercises. */
const compileCheckSchema = z.object({
  id: localIdSchema,
  kind: z.literal('compile'),
  description: z.string().max(300).optional(),
  hidden: z.literal(false).default(false),
});

/** How a whole program ends (G-005): an exit code, or a panic. Programs only. */
const exitCheckSchema = z.object({
  id: localIdSchema,
  kind: z.literal('exit'),
  code: z.int().min(0).max(255).default(0),
  panics: z.boolean().default(false),
  stdin: z.string().max(10_000).optional(),
  description: z.string().max(300).optional(),
  hidden: z.boolean().default(false),
});

export const codeCheckSchema = z.discriminatedUnion('kind', [
  callCheckSchema,
  stdoutCheckSchema,
  sourceCheckSchema,
  compileCheckSchema,
  exitCheckSchema,
]);
export type CodeCheck = z.infer<typeof codeCheckSchema>;
type SourceCheck = Extract<CodeCheck, { kind: 'source' }>;

const ENTRY_KINDS: readonly CodeCheck['kind'][] = ['call', 'source', 'compile'];
const PROGRAM_KINDS: readonly CodeCheck['kind'][] = ['stdout', 'source', 'compile', 'exit'];

/** The spec rules every code type shares: unique IDs, kinds that fit `entry`, run count. */
export function refineCodeChecks(
  entry: string | undefined,
  checks: readonly CodeCheck[],
  ctx: z.RefinementCtx,
  path: (string | number)[] = ['checks'],
): void {
  uniqueIds(
    checks.map((c) => c.id),
    ctx,
    path,
    'check',
  );
  const allowed = entry === undefined ? PROGRAM_KINDS : ENTRY_KINDS;
  checks.forEach((c, i) => {
    if (!allowed.includes(c.kind)) {
      ctx.addIssue({
        code: 'custom',
        message:
          entry === undefined
            ? `without entry, checks are ${PROGRAM_KINDS.join('/')}`
            : `with entry, checks are ${ENTRY_KINDS.join('/')}`,
        path: [...path, i, 'kind'],
      });
    }
  });
  if (entry === undefined && stdinsOf(checks).length > MAX_PLANNED_RUNS) {
    ctx.addIssue({
      code: 'custom',
      message: `at most ${String(MAX_PLANNED_RUNS)} different stdin values`,
      path,
    });
  }
}

export const publicCheckSchema = z.object({
  id: z.string(),
  kind: z.enum(['call', 'stdout', 'source', 'compile', 'exit']),
  description: z.string(),
  hidden: z.boolean(),
  /** Visible checks only. */
  args: z.array(z.string()).optional(),
  want: z.array(z.string()).optional(),
  stdin: z.string().optional(),
  text: z.string().optional(),
  match: z.enum(['exact', 'contains']).optional(),
});
export type PublicCheck = z.infer<typeof publicCheckSchema>;

export const codeAnswerSchema = z.object({
  code: z.string().max(CODE_ANSWER_MAX_LENGTH),
});
export type CodeAnswer = z.infer<typeof codeAnswerSchema>;

/** What the learner reads about a check. */
export function checkDescription(
  entry: string | undefined,
  check: CodeCheck,
  index: number,
): string {
  if (check.description) return check.description;
  switch (check.kind) {
    case 'source':
      return '코드 구조';
    case 'compile':
      return '컴파일 오류 없이 컴파일됨';
    default:
      break;
  }
  if (check.hidden) return `숨겨진 사례 ${String(index + 1)}`;
  if (check.kind === 'call') {
    return `${entry ?? '?'}(${check.args.join(', ')})의 결과가 ${check.want.join(', ')}`;
  }
  if (check.kind === 'exit') {
    return check.panics ? '실행하면 panic이 남' : `종료 코드 ${String(check.code)}로 끝남`;
  }
  return check.match === 'contains' ? '출력에 기대한 내용이 있음' : '출력이 기대한 그대로';
}

/** The distinct standard inputs of a program's checks; one program run each. */
export function stdinsOf(checks: readonly CodeCheck[]): string[] {
  const inputs = checks.flatMap((c) =>
    c.kind === 'stdout' || c.kind === 'exit' ? [c.stdin ?? ''] : [],
  );
  // A compile check alone still needs the program built once.
  if (inputs.length === 0 && checks.some((c) => c.kind === 'compile')) inputs.push('');
  return [...new Set(inputs)];
}

/** Public checks: hidden ones by name only (G-003). */
export function redactChecks(
  entry: string | undefined,
  checks: readonly CodeCheck[],
): PublicCheck[] {
  return checks.map((c, i) => {
    const description = checkDescription(entry, c, i);
    if (c.kind === 'source' || c.kind === 'compile') {
      return { id: c.id, kind: c.kind, description, hidden: false };
    }
    if (c.hidden) return { id: c.id, kind: c.kind, description, hidden: true };
    if (c.kind === 'call') {
      return { id: c.id, kind: c.kind, description, hidden: false, args: c.args, want: c.want };
    }
    if (c.kind === 'exit') {
      return {
        id: c.id,
        kind: c.kind,
        description,
        hidden: false,
        ...(c.stdin === undefined ? {} : { stdin: c.stdin }),
      };
    }
    return {
      id: c.id,
      kind: c.kind,
      description,
      hidden: false,
      text: c.text,
      match: c.match,
      ...(c.stdin === undefined ? {} : { stdin: c.stdin }),
    };
  });
}

/**
 * Standard packages a case's arguments or expected values may name (`errors.New("…")`,
 * `math.MaxInt`): the harness imports the ones the cases use.
 */
export const HARNESS_PACKAGES = [
  'errors',
  'math',
  'strings',
  'strconv',
  'time',
  'unicode',
] as const;

function harnessImports(checks: readonly CodeCheck[]): string[] {
  const text = checks.flatMap((c) => (c.kind === 'call' ? [...c.args, ...c.want] : [])).join('\n');
  return HARNESS_PACKAGES.filter((pkg) => new RegExp(`(^|[^\\w.])${pkg}\\.`).test(text));
}

/**
 * The harness for `call` checks: a second file of package main whose `main` calls the entry for
 * each case inside a recover, converts the expected expression to the result's type
 * (`want := got; want = <expr>`), compares with reflect.DeepEqual and prints one JSON line per
 * case after the secret marker.
 */
export function buildHarness(entry: string, checks: readonly CodeCheck[]): string {
  const used = harnessImports(checks);
  const cases = checks
    .filter((c) => c.kind === 'call')
    .map((c) => {
      const n = c.want.length;
      const got = Array.from({ length: n }, (_, i) => `got${String(i)}`);
      const lines = [
        `\tpioHarnessCase(${JSON.stringify(c.id)}, func() (string, string, bool) {`,
        `\t\t${got.join(', ')} := ${entry}(${c.args.join(', ')})`,
        ...c.want.flatMap((w, i) => [
          `\t\twant${String(i)} := got${String(i)}`,
          `\t\twant${String(i)} = ${w}`,
        ]),
        `\t\treturn pioHarnessShow(${got.join(', ')}), pioHarnessShow(${c.want.map((_, i) => `want${String(i)}`).join(', ')}), ${got
          .map((g, i) => `pioHarnessReflect.DeepEqual(${g}, want${String(i)})`)
          .join(' && ')}`,
        '\t})',
      ];
      return lines.join('\n');
    });
  return `package main

import (
	pioHarnessJSON "encoding/json"
	pioHarnessFmt "fmt"
	pioHarnessReflect "reflect"
	pioHarnessStrings "strings"${used.map((pkg) => `\n\t"${pkg}"`).join('')}
)

func main() {
${cases.join('\n')}
}

func pioHarnessShow(values ...any) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = pioHarnessFmt.Sprintf("%#v", v)
	}
	return pioHarnessStrings.Join(parts, ", ")
}

func pioHarnessCase(id string, f func() (string, string, bool)) {
	defer func() {
		if r := recover(); r != nil {
			pioHarnessEmit(id, "panic", pioHarnessFmt.Sprint(r), "", false)
		}
	}()
	got, want, ok := f()
	pioHarnessEmit(id, "ok", got, want, ok)
}

func pioHarnessEmit(id, status, got, want string, ok bool) {
	line, _ := pioHarnessJSON.Marshal(map[string]any{"id": id, "status": status, "got": got, "want": want, "ok": ok})
	pioHarnessFmt.Println("\\n${MARKER_PLACEHOLDER}" + string(line))
}
`;
}

const caseLineSchema = z.object({
  id: z.string(),
  status: z.enum(['ok', 'panic']),
  got: z.string(),
  want: z.string(),
  ok: z.boolean(),
});
type CaseLine = z.infer<typeof caseLineSchema>;

/** Result lines the harness printed after the marker; anything else on stdout is the learner's. */
function harnessLines(stdout: string, marker: string): Map<string, CaseLine> {
  const out = new Map<string, CaseLine>();
  for (const line of stdout.split('\n')) {
    const at = line.indexOf(marker);
    if (at < 0) continue;
    try {
      const parsed = caseLineSchema.safeParse(JSON.parse(line.slice(at + marker.length)));
      if (parsed.success && !out.has(parsed.data.id)) out.set(parsed.data.id, parsed.data);
    } catch {
      // Not a harness line.
    }
  }
  return out;
}

/** Why a program did not finish normally, for check results and feedback. */
const STOP_REASONS: Partial<Record<GoRanProgram['outcome'], { reason: string; message: string }>> =
  {
    'compile-error': { reason: 'COMPILE_ERROR', message: '컴파일 오류가 있어요.' },
    'compile-timeout': { reason: 'COMPILE_TIMEOUT', message: '컴파일이 너무 오래 걸렸어요.' },
    'compile-output-limit': {
      reason: 'COMPILE_ERROR',
      message: '컴파일 오류 메시지가 너무 길어요.',
    },
    panic: { reason: 'PANIC', message: '실행 중 panic이 났어요.' },
    fatal: { reason: 'FATAL', message: 'Go 런타임이 프로그램을 멈췄어요.' },
    memory: { reason: 'MEMORY', message: '메모리를 너무 많이 썼어요.' },
    timeout: {
      reason: 'TIMEOUT',
      message: '5초 안에 끝나지 않았어요. 끝나지 않는 반복문이 있는지 확인해 보세요.',
    },
    'output-limit': { reason: 'OUTPUT_LIMIT', message: '출력이 너무 많아요.' },
    crash: { reason: 'CRASH', message: '실행 환경에 문제가 생겼어요. 다시 제출해 주세요.' },
  };

/**
 * Compiler text for the learner: their file's lines as written; errors inside the harness say
 * only that the function does not match (they could show hidden cases' arguments).
 */
export function learnerCompileText(output: string, entry: string | undefined): string {
  if (output.includes('main redeclared') && entry !== undefined) {
    return `이 문제는 main 함수 없이 ${entry} 함수만 작성해요.`;
  }
  const lines = output.split('\n').filter((l) => l.trim() !== '');
  const mine = lines.filter((l) => !l.includes(HARNESS_FILE));
  const harness = lines.length - mine.length;
  const notes = [...mine];
  if (harness > 0 && entry !== undefined) {
    notes.push(
      `${entry} 함수의 이름, 매개변수, 반환값이 문제에서 말한 모양과 같은지 확인해 보세요.`,
    );
  }
  return notes.join('\n');
}

/** The run plan for code `code` against `checks` (G-003, G-004). */
export function buildCodePlan(
  entry: string | undefined,
  allChecks: readonly CodeCheck[],
  code: string,
  purpose: 'interactive' | 'grading' | 'verification',
): GoRunPlan {
  const learner = { name: LEARNER_FILE, content: code };
  const checks = purpose === 'interactive' ? allChecks.filter((c) => !c.hidden) : allChecks;
  const analyze = allChecks.some((c) => c.kind === 'source') ? { analyze: { source: code } } : {};
  if (entry !== undefined) {
    return {
      ...analyze,
      runs: [
        {
          id: 'calls',
          files: [learner, { name: HARNESS_FILE, content: buildHarness(entry, checks) }],
        },
      ],
    };
  }
  return {
    ...analyze,
    runs: stdinsOf(allChecks).map((stdin, i) => ({
      id: `stdin-${String(i)}`,
      files: [learner],
      ...(stdin === '' ? {} : { stdin }),
    })),
  };
}

function gradeChecks(entry: string | undefined, checks: readonly CodeCheck[], run: GoRun) {
  const checkResults: CheckResult[] = [];
  const feedback: FeedbackItem[] = [];
  // An object, so the closures below can raise it (a `let` would stay narrowed to 'ok').
  const state: { outcome: RunOutcome } = { outcome: 'ok' };
  const stops = new Set<string>();

  const stopOf = (ran: GoRanProgram | undefined) => {
    if (!ran) return STOP_REASONS.crash;
    if (ran.outcome === 'exit')
      return ran.exitCode === 0
        ? undefined
        : {
            reason: 'EXIT_CODE',
            message: `프로그램이 종료 코드 ${String(ran.exitCode)}로 끝났어요.`,
          };
    return STOP_REASONS[ran.outcome];
  };
  const noteStop = (ran: GoRanProgram | undefined) => {
    if (!ran) {
      state.outcome = 'sandbox_failure';
      return;
    }
    if (ran.outcome === 'crash') state.outcome = 'sandbox_failure';
    else if (state.outcome === 'ok' && ran.outcome !== 'exit') state.outcome = 'learner_failure';
    const key = `${ran.id}:${ran.outcome}`;
    if (stops.has(key)) return;
    stops.add(key);
    if (ran.outcome === 'compile-error') {
      feedback.push({
        level: 'error',
        code: 'COMPILE_ERROR',
        message: `컴파일 오류가 있어요.\n${learnerCompileText(ran.compileOutput ?? '', entry)}`,
      });
    } else {
      const stop = stopOf(ran);
      if (stop) {
        const first = ran.stderr.split('\n').find((l) => l.trim() !== '');
        feedback.push({
          level: 'error',
          code: stop.reason,
          message: first ? `${stop.message} ${first}` : stop.message,
        });
      }
    }
  };

  const sourceResult = (check: SourceCheck, i: number): CheckResult => {
    const base = {
      id: check.id,
      kind: check.kind,
      required: true,
      weight: 1,
      visible: true,
      description: checkDescription(entry, check, i),
    };
    if (!run.facts) {
      // The analyzer itself failed: not evidence about the learner.
      state.outcome = 'sandbox_failure';
      return { ...base, passed: false, reason: 'CRASH' };
    }
    const verdict = judgeSource(check, run.facts);
    if (verdict.passed) return { ...base, passed: true };
    return {
      ...base,
      passed: false,
      reason: verdict.reason ?? 'SOURCE_MISSING',
      ...(verdict.rule === undefined
        ? {}
        : {
            detail:
              verdict.reason === 'SOURCE_FORBIDDEN'
                ? { actual: verdict.rule }
                : { expected: verdict.rule },
          }),
    };
  };

  const compileResult = (
    check: Extract<CodeCheck, { kind: 'compile' }>,
    i: number,
    ran: GoRanProgram | undefined,
  ): CheckResult => {
    const base = {
      id: check.id,
      kind: check.kind,
      required: true,
      weight: 1,
      visible: true,
      description: checkDescription(entry, check, i),
    };
    if (ran && !ran.outcome.startsWith('compile') && ran.outcome !== 'crash') {
      return { ...base, passed: true };
    }
    noteStop(ran);
    return { ...base, passed: false, reason: stopOf(ran)?.reason ?? 'COMPILE_ERROR' };
  };

  const exitResult = (
    check: Extract<CodeCheck, { kind: 'exit' }>,
    i: number,
    ran: GoRanProgram | undefined,
  ): CheckResult => {
    const base = {
      id: check.id,
      kind: check.kind,
      required: true,
      weight: 1,
      visible: !check.hidden,
      description: checkDescription(entry, check, i),
    };
    const passed = check.panics
      ? ran?.outcome === 'panic'
      : ran?.outcome === 'exit' && ran.exitCode === check.code;
    if (passed) return { ...base, passed: true };
    // An unexpected stop (compile error, timeout, …) is also reported as feedback.
    if (!ran || (ran.outcome !== 'exit' && ran.outcome !== 'panic')) noteStop(ran);
    const actual = !ran
      ? '결과 없음'
      : ran.outcome === 'exit'
        ? `종료 코드 ${String(ran.exitCode)}`
        : ran.outcome === 'panic'
          ? 'panic'
          : (STOP_REASONS[ran.outcome]?.message ?? ran.outcome);
    return {
      ...base,
      passed: false,
      reason:
        ran?.outcome === 'panic' && !check.panics ? 'PANIC' : (stopOf(ran)?.reason ?? 'EXIT_CODE'),
      ...(check.hidden
        ? {}
        : {
            detail: {
              expected: check.panics ? 'panic' : `종료 코드 ${String(check.code)}`,
              actual,
            },
          }),
    };
  };

  if (entry !== undefined) {
    const ran = run.runs.find((r) => r.id === 'calls');
    const lines = ran ? harnessLines(ran.stdout, run.marker) : new Map<string, CaseLine>();
    checks.forEach((check, i) => {
      if (check.kind === 'source') {
        checkResults.push(sourceResult(check, i));
        return;
      }
      if (check.kind === 'compile') {
        checkResults.push(compileResult(check, i, ran));
        return;
      }
      const line = lines.get(check.id);
      const base = {
        id: check.id,
        kind: check.kind,
        required: true,
        weight: 1,
        visible: !check.hidden,
        description: checkDescription(entry, check, i),
      };
      if (line?.status === 'ok') {
        checkResults.push({
          ...base,
          passed: line.ok,
          ...(line.ok ? {} : { reason: 'MISMATCH' }),
          ...(!line.ok && !check.hidden
            ? { detail: { expected: line.want, actual: line.got } }
            : {}),
        });
      } else if (line?.status === 'panic') {
        checkResults.push({
          ...base,
          passed: false,
          reason: 'PANIC',
          ...(check.hidden ? {} : { detail: { actual: `panic: ${line.got}` } }),
        });
      } else {
        checkResults.push({ ...base, passed: false, reason: stopOf(ran)?.reason ?? 'NO_RESULT' });
      }
    });
    const calls = checks.filter((c) => c.kind === 'call').length;
    if (ran?.outcome !== 'exit' || lines.size < calls) noteStop(ran);
  } else {
    const stdins = stdinsOf(checks);
    checks.forEach((check, i) => {
      if (check.kind === 'source') {
        checkResults.push(sourceResult(check, i));
        return;
      }
      if (check.kind === 'compile') {
        checkResults.push(compileResult(check, i, run.runs[0]));
        return;
      }
      if (check.kind !== 'stdout' && check.kind !== 'exit') return;
      const ran = run.runs.find(
        (r) => r.id === `stdin-${String(stdins.indexOf(check.stdin ?? ''))}`,
      );
      if (check.kind === 'exit') {
        checkResults.push(exitResult(check, i, ran));
        return;
      }
      const base = {
        id: check.id,
        kind: check.kind,
        required: true,
        weight: 1,
        visible: !check.hidden,
        description: checkDescription(entry, check, i),
      };
      const stop = stopOf(ran);
      if (!ran || stop) {
        noteStop(ran);
        checkResults.push({ ...base, passed: false, reason: stop?.reason ?? 'NO_RESULT' });
        return;
      }
      const actual = normalizeOutputLines(ran.stdout);
      const expected = normalizeOutputLines(check.text);
      const passed =
        check.match === 'contains'
          ? normalizeOutputLines(ran.stdout).join('\n').includes(expected.join('\n'))
          : actual.length === expected.length && actual.every((l, j) => l === expected[j]);
      checkResults.push({
        ...base,
        passed,
        ...(passed ? {} : { reason: 'MISMATCH' }),
        ...(!passed && !check.hidden
          ? { detail: { expected: expected.join('\n'), actual: actual.join('\n') } }
          : {}),
      });
    });
  }
  return { checkResults, feedback, outcome: state.outcome };
}

/**
 * The grade of a code submission (G-003): every check passed is correct. A run the server could
 * not make, or an analyzer failure, is a sandbox failure and does not reach the learning engine.
 */
export function gradeCode(input: {
  typeId: string;
  version: number;
  entry: string | undefined;
  checks: readonly CodeCheck[];
  run: GoRun | undefined;
}): GradeResult & { allPassed: boolean } {
  if (!input.run) {
    return {
      ...buildResult({
        typeId: input.typeId,
        version: input.version,
        correct: false,
        score: 0,
        run: 'sandbox_failure',
        feedback: [
          {
            level: 'error',
            code: 'RUN_MISSING',
            message: '코드를 실행하지 못했어요. 다시 제출해 주세요.',
          },
        ],
      }),
      allPassed: false,
    };
  }
  const { checkResults, feedback, outcome } = gradeChecks(input.entry, input.checks, input.run);
  const passed = checkResults.filter((c) => c.passed).length;
  const allPassed = passed === checkResults.length && outcome !== 'sandbox_failure';
  if (allPassed) {
    feedback.unshift({
      level: 'success',
      code: 'ALL_CHECKS_PASSED',
      message: '모든 사례를 통과했어요.',
    });
  }
  return {
    ...buildResult({
      typeId: input.typeId,
      version: input.version,
      correct: allPassed,
      score: checkResults.length === 0 ? 0 : passed / checkResults.length,
      feedback,
      checkResults,
      // A program that was meant to panic and did is not a learner failure.
      run: allPassed ? 'ok' : outcome,
    }),
    allPassed,
  };
}

/** Static checks of a code type's Go files: package main, the entry, no main with entry. */
export function verifyCodeFiles(
  entry: string | undefined,
  files: readonly (readonly [name: string, code: string])[],
  checks: readonly CodeCheck[],
): VerifyIssue[] {
  const issues: VerifyIssue[] = [];
  for (const [name, code] of files) {
    if (!/^package main\b/m.test(code)) {
      issues.push({
        severity: 'error',
        code: 'NOT_MAIN_PACKAGE',
        message: `${name}은 package main이어야 합니다`,
        path: name,
      });
    }
    if (entry !== undefined && !new RegExp(`\\bfunc ${entry}\\(`).test(code)) {
      issues.push({
        severity: 'error',
        code: 'ENTRY_MISSING',
        message: `${name}에 func ${entry}(가 없습니다`,
        path: name,
      });
    }
    if (entry !== undefined && /\bfunc main\(/.test(code)) {
      issues.push({
        severity: 'error',
        code: 'MAIN_WITH_ENTRY',
        message: `entry가 있는 문제의 ${name}에는 main 함수를 두지 않습니다`,
        path: name,
      });
    }
  }
  if (checks.every((c) => c.hidden)) {
    issues.push({
      severity: 'warning',
      code: 'ALL_HIDDEN',
      message: '보이는 사례가 하나도 없습니다',
      path: 'checks',
    });
  }
  return issues;
}

/** Lines of the solution that are not in the given code: answer-leak fingerprints. */
export function solutionKeyLines(solution: string, given: string): string[] {
  const known = new Set(given.split('\n').map((l) => l.trim()));
  return solution
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 8 && !known.has(l));
}
