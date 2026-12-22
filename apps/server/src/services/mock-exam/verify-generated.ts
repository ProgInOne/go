import {
  buildRunPlan,
  executeRunPlan,
  expectedFromObservation,
  fillTemplate,
  gradeSubmission,
  observeSymptom,
  parseSpec,
  referenceFill,
  type FillBlankSpec,
  type FindBugLineSpec,
  type FixBugSpec,
  type ImplementFunctionSpec,
  type PredictObservation,
  type PredictOutputSpec,
  type SymptomRun,
} from '@proginone/exercise-kit';
import type { GoRunner, GoRunResult } from '@proginone/go-runner';
import { randomBytes } from 'node:crypto';

/**
 * Execution verification of one AI-generated mock exam candidate (D-104) with the learner's Go
 * (G-002). Go runs code on the server (`runSource: server`), so the app's
 * `/generated-exercises/:id/verify` route runs the hidden checks here — the Go counterpart of the
 * content-cli's `check --run` verification (`tools/content-cli/src/run-check.ts`) — and posts
 * the verdict to `POST /mock-exams/:id/verifications`. The same rules as content-cli: the answer
 * key of a `predict_output` comes from repeated deterministic runs, a code exercise's solution
 * passes every check while its starter fails one, and `find_bug_line`'s buggy code shows the
 * symptom while `fixedCode` runs clean.
 */

export interface GeneratedVerdict {
  status: 'pass' | 'fail';
  expected?: unknown;
  messages: string[];
}

type Runner = Pick<GoRunner, 'run' | 'format' | 'analyze'>;

interface Candidate {
  type: string;
  /** Validated spec (with `expected` removed for predict_output before a run). */
  spec: Record<string, unknown>;
}

const SEED = 1;

const asFile = (code: string) => (code.endsWith('\n') ? code : `${code}\n`);

/** First line where `a` and `b` differ, 1-based. */
function firstDifference(a: string, b: string): number {
  const x = a.split('\n');
  const y = b.split('\n');
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) if (x[i] !== y[i]) return i + 1;
  return n;
}

const pass = (messages: string[], expected?: unknown): GeneratedVerdict =>
  expected === undefined
    ? { status: 'pass', messages: messages.slice(0, 20) }
    : { status: 'pass', expected, messages: messages.slice(0, 20) };
const fail = (messages: string[]): GeneratedVerdict => ({
  status: 'fail',
  messages: messages.slice(0, 20),
});

const kitMessage = (error: unknown) => (error instanceof Error ? error.message : String(error));

function observationOf(result: GoRunResult): PredictObservation {
  if (result.phase === 'compile') {
    return result.compile.reason === 'compile-error'
      ? { kind: 'compile-error' }
      : { kind: 'other', reason: `compile ${result.compile.reason}` };
  }
  const { reason, exitCode, stdout } = result.run;
  if (reason === 'exit' && exitCode === 0) return { kind: 'output', stdout };
  if (reason === 'panic') return { kind: 'panic' };
  return { kind: 'other', reason: reason === 'exit' ? `종료 코드 ${String(exitCode)}` : reason };
}

const sameObservation = (a: PredictObservation, b: PredictObservation) =>
  JSON.stringify(a) === JSON.stringify(b);

async function verifyPredict(runner: Runner, spec: PredictOutputSpec): Promise<GeneratedVerdict> {
  const program = {
    files: [{ name: 'main.go', content: asFile(spec.code) }],
    ...(spec.stdin === undefined ? {} : { stdin: spec.stdin }),
  };
  const first = observationOf(await runner.run({ ...program, randomSeed: SEED }));
  const second = observationOf(await runner.run({ ...program, randomSeed: SEED + 1 }));
  if (!sameObservation(first, second)) {
    return fail([
      '실행할 때마다 결과가 다릅니다(맵 순회 순서, 난수 등). 결과가 하나로 정해지는 코드를 쓰세요',
    ]);
  }
  const key = expectedFromObservation(spec, first);
  return key.ok
    ? pass([], key.expected)
    : fail([`실행 결과로 기대값을 만들 수 없습니다: ${key.message}`]);
}

const CODE_TYPES = ['implement_function', 'fix_bug', 'fill_blank'] as const;

async function verifyCode(
  runner: Runner,
  typeId: string,
  spec: ImplementFunctionSpec | FixBugSpec | FillBlankSpec,
): Promise<GeneratedVerdict> {
  // fill_blank: text mode runs nothing; code mode runs the template with the reference fill.
  if ('template' in spec && spec.mode === 'text') return pass([]);
  const solutionName = 'template' in spec ? '정답을 채운 template' : 'solution';
  const solution =
    'template' in spec ? fillTemplate(spec.template, referenceFill(spec)) : spec.solution;
  const given = 'buggy' in spec ? spec.buggy : 'starter' in spec ? spec.starter : null;
  const givenName = 'buggy' in spec ? 'buggy' : 'starter';
  const problems: string[] = [];
  const files: (readonly [string, string])[] = [[solutionName, solution]];
  if (given !== null) files.unshift([givenName, given]);
  for (const [name, code] of files) {
    const formatted = await runner.format(asFile(code));
    // Code with a bug may not even parse; that is the bug, not a format problem.
    if (!formatted.ok) {
      if (name !== 'buggy') problems.push(`${name}를 gofmt로 정리하지 못했습니다`);
    } else if (formatted.source !== asFile(code)) {
      problems.push(
        `${name}가 gofmt 형식이 아닙니다(${String(firstDifference(asFile(code), formatted.source))}번째 줄부터)`,
      );
    }
  }
  const grade = async (code: string) => {
    const answer = { code: asFile(code) };
    const plan = buildRunPlan({ typeId, spec, answer, purpose: 'grading' });
    const run = await executeRunPlan(
      plan,
      randomBytes(16).toString('hex'),
      (input) => runner.run(input),
      (source) => runner.analyze(source),
    );
    return gradeSubmission({ typeId, spec, answer, run });
  };
  const solved = await grade(solution);
  if (!solved.correct) {
    const failed = (solved.checkResults ?? []).filter((c) => !c.passed).map((c) => c.id);
    const why = solved.feedback
      .find((f) => f.level === 'error')
      ?.message.split('\n')
      .slice(0, 2)
      .join(' ');
    problems.push(
      `${'template' in spec ? '정답을 채운 코드가' : '모범 답안이'} 통과하지 못합니다${failed.length > 0 ? `(${failed.join(', ')})` : ''}${why ? `: ${why}` : ''}`,
    );
  }
  if (given !== null && (await grade(given)).correct) {
    problems.push(
      givenName === 'buggy'
        ? '버그가 있는 코드가 모든 사례를 통과합니다. 체크가 버그를 잡지 못합니다'
        : '시작 코드만으로 모든 사례를 통과합니다. 학습자가 고칠 것이 없습니다',
    );
  }
  return problems.length === 0 ? pass([]) : fail(problems);
}

function symptomRunOf(result: GoRunResult): SymptomRun {
  if (result.phase === 'compile') {
    return result.compile.reason === 'compile-error'
      ? { kind: 'compile-error', output: result.compile.output }
      : { kind: 'other', reason: `컴파일하지 못함(${result.compile.reason})` };
  }
  const { reason, exitCode, stdout, stderr } = result.run;
  if (reason === 'exit' && exitCode !== null) return { kind: 'exit', exitCode, stdout, stderr };
  if (reason === 'panic') return { kind: 'panic', stdout, stderr };
  return { kind: 'other', reason };
}

async function verifyFindBug(runner: Runner, spec: FindBugLineSpec): Promise<GeneratedVerdict> {
  const problems: string[] = [];
  const observe = async (name: string, code: string) => {
    const formatted = await runner.format(asFile(code));
    if (!formatted.ok) problems.push(`${name}를 gofmt로 정리하지 못했습니다`);
    else if (formatted.source !== asFile(code)) {
      problems.push(
        `${name}가 gofmt 형식이 아닙니다(${String(firstDifference(asFile(code), formatted.source))}번째 줄부터)`,
      );
    }
    const ran = await runner.run({
      files: [{ name: 'main.go', content: asFile(code) }],
      ...(spec.stdin === undefined ? {} : { stdin: spec.stdin }),
      randomSeed: SEED,
    });
    return observeSymptom(spec.symptomCheck, symptomRunOf(ran));
  };
  const buggy = await observe('code', spec.code);
  if (!buggy.shown) {
    problems.push(`버그 코드가 symptomCheck와 다르게 동작합니다(실제: ${buggy.summary})`);
  }
  const fixed = await observe('fixedCode', spec.fixedCode);
  if (!fixed.clean) {
    problems.push(`fixedCode가 정상으로 끝나지 않습니다(실제: ${fixed.summary})`);
  } else if (fixed.shown) {
    problems.push('fixedCode에도 같은 증상이 나타납니다');
  }
  return problems.length === 0 ? pass([]) : fail(problems);
}

/** Verdict of one draft generated candidate, run on the server with the learner's Go. */
export async function verifyGenerated(
  candidate: Candidate,
  runner: Runner,
): Promise<GeneratedVerdict> {
  try {
    if (candidate.type === 'predict_output') {
      const { expected: _stored, ...raw } = candidate.spec;
      const spec = parseSpec('predict_output', raw) as PredictOutputSpec;
      return await verifyPredict(runner, spec);
    }
    if (candidate.type === 'find_bug_line') {
      const spec = parseSpec('find_bug_line', candidate.spec) as FindBugLineSpec;
      return await verifyFindBug(runner, spec);
    }
    if ((CODE_TYPES as readonly string[]).includes(candidate.type)) {
      const spec = parseSpec(candidate.type, candidate.spec) as
        ImplementFunctionSpec | FixBugSpec | FillBlankSpec;
      return await verifyCode(runner, candidate.type, spec);
    }
    return fail(['실행할 코드가 없는 유형입니다']);
  } catch (error) {
    return fail([`실행 검증을 할 수 없습니다: ${kitMessage(error)}`]);
  }
}
