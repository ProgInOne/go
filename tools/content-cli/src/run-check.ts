import {
  assembleParsons,
  buildRunPlan,
  executeRunPlan,
  expectedFromObservation,
  fillTemplate,
  gradeSubmission,
  observeSymptom,
  parsonsReferenceAnswer,
  parseSpec,
  referenceFill,
  type FillBlankSpec,
  type FindBugLineSpec,
  type FixBugSpec,
  type ImplementFunctionSpec,
  type ParsonsSpec,
  type PredictObservation,
  type PredictOutputSpec,
  type SymptomRun,
} from '@proginone/exercise-kit';
import type { ExerciseSource } from '@proginone/content-schema';
import type {
  CheckResult,
  LessonNode,
  RunCheckItem,
  RunCheckLanguage,
  RunTask,
  VerifyOutcome,
} from '@proginone/content-kit';
import type { GoRunner, GoRunResult } from '@proginone/go-runner';
import { randomBytes } from 'node:crypto';

/**
 * Execution verification for `content:check --run` (G-002, G-003, G-005, G-006). The order
 * (collect → run → expectation file → recheck, and `--frozen`) is `@proginone/content-kit`'s; this
 * module only supplies the Go tasks and what a run means.
 */

type Runner = Pick<GoRunner, 'run' | 'format' | 'analyze'>;

/** One lesson example as the run check sees it. */
interface ExampleJob {
  file: string;
  /** `<lesson id>#<example id>`, as in messages. */
  id: string;
  code: string;
  expectError: boolean;
}

/** Random seed for checks: the same program prints the same thing on every run. */
const SEED = 1;

const at = (job: ExampleJob) => `<RunnableExample id="${job.id.split('#')[1] ?? ''}">`;

/** The source as the learner's editor gets it: the fenced block plus a final newline. */
const asFile = (code: string) => (code.endsWith('\n') ? code : `${code}\n`);

/** First line where `a` and `b` differ, 1-based. */
function firstDifference(a: string, b: string): number {
  const x = a.split('\n');
  const y = b.split('\n');
  const n = Math.max(x.length, y.length);
  for (let i = 0; i < n; i++) if (x[i] !== y[i]) return i + 1;
  return n;
}

const pass = (): VerifyOutcome => ({ status: 'pass', messages: [] });
const skip = (): VerifyOutcome => ({ status: 'skip', messages: [] });
const fail = (messages: string[]): VerifyOutcome =>
  messages.length === 0 ? pass() : { status: 'fail', messages };

interface ComponentNode {
  type: 'component';
  name: string;
  props: Record<string, string | boolean | string[]>;
  children: LessonNode[];
}

/** Walks a compiled lesson tree and collects `RunnableExample` components, in body order. */
function collectExamples(tree: readonly LessonNode[]): ComponentNode[] {
  const out: ComponentNode[] = [];
  const walk = (nodes: readonly LessonNode[]) => {
    for (const node of nodes) {
      if (node.type === 'component') {
        const component = node as ComponentNode;
        if (component.name === 'RunnableExample') out.push(component);
        walk(component.children);
      } else {
        const children = (node as { children?: LessonNode[] }).children;
        if (Array.isArray(children)) walk(children);
      }
    }
  };
  walk(tree);
  return out;
}

/**
 * Compiles and runs every lesson `<RunnableExample>` with the real Go, the way the app does, and
 * checks that it is gofmt-formatted. An example must run without errors unless it is marked
 * `expectError`, which must fail to compile. Drafts are included: running comes before review.
 */
async function verifyExample(runner: Runner, job: ExampleJob): Promise<VerifyOutcome> {
  const problems: string[] = [];
  const source = asFile(job.code);

  const formatted = await runner.format(source);
  if (formatted.ok) {
    if (formatted.source !== source) {
      problems.push(
        `gofmt 형식이 아닙니다(코드 ${String(firstDifference(source, formatted.source))}번째 줄부터). gofmt로 정리한 코드를 쓰세요`,
      );
    }
  } else if (formatted.reason !== 'syntax-error' || !job.expectError) {
    problems.push(
      formatted.reason === 'syntax-error'
        ? `문법 오류: ${formatted.output.split('\n')[0] ?? ''}`
        : `gofmt를 실행하지 못했습니다: ${formatted.message}`,
    );
  }

  const ran = await runner.run({
    files: [{ name: 'main.go', content: source }],
    randomSeed: SEED,
  });
  if (ran.phase === 'compile') {
    const c = ran.compile;
    if (c.reason !== 'compile-error') {
      problems.push(`컴파일하지 못했습니다(${c.reason})`);
    } else if (!job.expectError) {
      problems.push(
        `컴파일 오류가 납니다. 의도한 오류라면 expectError를 표시하세요: ${c.output.split('\n')[0] ?? ''}`,
      );
    }
  } else if (job.expectError) {
    problems.push('expectError로 표시했지만 컴파일됩니다. 표시를 지우거나 코드를 확인하세요');
  } else if (ran.run.reason !== 'exit' || ran.run.exitCode !== 0) {
    const first = ran.run.stderr.split('\n')[0] ?? '';
    problems.push(
      `오류 없이 끝나야 합니다(${ran.run.reason}, 종료 코드 ${String(ran.run.exitCode)})${first ? `: ${first}` : ''}`,
    );
  }
  return {
    status: problems.length === 0 ? 'pass' : 'fail',
    messages: problems.map((p) => `${at(job)}: ${p}`),
  };
}

/** How a run ended, as a predict_output answer key sees it. */
export function observationOf(result: GoRunResult): PredictObservation {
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

/**
 * Runs every predict_output program (drafts included) and returns its answer key. Each program
 * runs twice with different random seeds: a key that depends on randomness, such as map iteration
 * order, would not be one answer.
 */
async function verifyPredict(runner: Runner, data: ExerciseSource): Promise<VerifyOutcome> {
  let spec: PredictOutputSpec;
  try {
    // `expected` is ours to compute; the content check reports an authored one.
    const { expected: _ignored, ...raw } = data.spec;
    spec = parseSpec('predict_output', raw) as PredictOutputSpec;
  } catch {
    return skip(); // The content check reports the spec errors.
  }
  const program = {
    files: [{ name: 'main.go', content: spec.code.endsWith('\n') ? spec.code : `${spec.code}\n` }],
    ...(spec.stdin === undefined ? {} : { stdin: spec.stdin }),
  };
  const first = observationOf(await runner.run({ ...program, randomSeed: SEED }));
  const second = observationOf(await runner.run({ ...program, randomSeed: SEED + 1 }));
  if (!sameObservation(first, second)) {
    return fail([
      '실행 검증: 실행할 때마다 결과가 다릅니다(맵 순회 순서, 난수 등). 결과가 하나로 정해지는 코드를 쓰세요',
    ]);
  }
  const key = expectedFromObservation(spec, first);
  return key.ok
    ? { status: 'pass', messages: [], expected: key.expected }
    : fail([`실행 검증: ${key.message}`]);
}

/** Types whose solution and given code content:check:run grades (G-003, G-005). */
const CODE_TYPES = ['implement_function', 'fix_bug', 'fill_blank'] as const;

/**
 * implement_function (G-003): the starter and solution are gofmt-formatted, the solution passes
 * every check and the starter fails at least one, graded exactly the way the server grades.
 */
async function verifyCode(runner: Runner, data: ExerciseSource): Promise<VerifyOutcome> {
  const typeId = data.type;
  let parsed: ImplementFunctionSpec | FixBugSpec | FillBlankSpec;
  try {
    parsed = parseSpec(typeId, data.spec) as ImplementFunctionSpec | FixBugSpec | FillBlankSpec;
  } catch {
    return skip(); // The content check reports the spec errors.
  }
  // fill_blank: text mode runs nothing; code mode runs the template with the reference fill.
  if ('template' in parsed && parsed.mode === 'text') return pass();
  const spec = parsed;
  const solution =
    'template' in spec ? fillTemplate(spec.template, referenceFill(spec)) : spec.solution;
  // What the learner starts from: the starter or the code with the bug (none for blanks).
  const given = 'buggy' in spec ? spec.buggy : 'starter' in spec ? spec.starter : null;
  const givenName = 'buggy' in spec ? 'buggy' : 'starter';
  const solutionName = 'template' in spec ? '정답을 채운 template' : 'solution';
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
    // fill_blank code mode grades blanks (the reference fill), not raw code.
    const answer = 'template' in spec ? referenceFill(spec) : { code: asFile(code) };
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
  return fail(problems.map((p) => `실행 검증: ${p}`));
}

/** A go-runner result as a find_bug_line symptom check sees it. */
export function symptomRunOf(result: GoRunResult): SymptomRun {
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

/**
 * find_bug_line (G-006): the buggy and fixed programs are gofmt-formatted and compile; the buggy
 * one shows exactly the authored symptom and the fixed one exits normally without it.
 */
async function verifyFindBug(runner: Runner, data: ExerciseSource): Promise<VerifyOutcome> {
  let spec: FindBugLineSpec;
  try {
    spec = parseSpec('find_bug_line', data.spec) as FindBugLineSpec;
  } catch {
    return skip(); // The content check reports the spec errors.
  }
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
  return fail(problems.map((p) => `실행 검증: ${p}`));
}

/**
 * parsons (G-006). With checks: the correct order and every alternative pass all checks, and a
 * distractor put in place of the line it `replaces` fails one. Without checks, lines starting
 * with `package` form a whole program, which must compile in the correct order.
 */
async function verifyParsons(runner: Runner, data: ExerciseSource): Promise<VerifyOutcome> {
  let spec: ParsonsSpec;
  try {
    spec = parseSpec('parsons', data.spec) as ParsonsSpec;
  } catch {
    return skip(); // The content check reports the spec errors.
  }
  const problems: string[] = [];
  const lineIds = spec.lines.map((l) => l.id);
  if (!spec.checks) {
    if (/^package\b/.test(spec.lines[0]?.code.trim() ?? '')) {
      const ran = await runner.run({
        files: [{ name: 'main.go', content: assembleParsons(spec, parsonsReferenceAnswer(spec)) }],
        randomSeed: SEED,
      });
      if (ran.phase === 'compile') {
        const c = ran.compile;
        problems.push(
          `정답 순서의 코드가 컴파일되지 않습니다${c.reason === 'compile-error' ? `: ${c.output.split('\n')[0] ?? ''}` : `(${c.reason})`}`,
        );
      }
    }
  } else {
    const grade = async (order: readonly string[]) => {
      const answer = parsonsReferenceAnswer(spec, order);
      const plan = buildRunPlan({ typeId: 'parsons', spec, answer, purpose: 'grading' });
      const run = await executeRunPlan(
        plan,
        randomBytes(16).toString('hex'),
        (input) => runner.run(input),
        (source) => runner.analyze(source),
      );
      return gradeSubmission({ typeId: 'parsons', spec, answer, run });
    };
    const orders = [
      { name: '정답 순서', order: lineIds },
      ...spec.alternatives.map((order, i) => ({
        name: `alternatives ${String(i + 1)}번 순서`,
        order,
      })),
    ];
    for (const { name, order } of orders) {
      const graded = await grade(order);
      if (!graded.correct) {
        const failed = (graded.checkResults ?? []).filter((c) => !c.passed).map((c) => c.id);
        problems.push(
          `${name}의 코드가 통과하지 못합니다${failed.length > 0 ? `(${failed.join(', ')})` : ''}`,
        );
      }
    }
    for (const d of spec.distractors) {
      if (d.replaces === undefined) continue;
      const order = lineIds.map((id) => (id === d.replaces ? d.id : id));
      if ((await grade(order)).correct) {
        problems.push(
          `방해 줄 ${d.id}를 ${d.replaces} 자리에 넣어도 모든 체크를 통과합니다. 체크가 방해 줄을 잡지 못합니다`,
        );
      }
    }
  }
  return fail(problems.map((p) => `실행 검증: ${p}`));
}

/** Exercises of the content tree, with their files. */
const exercisesOf = (result: CheckResult) =>
  result.source.courses.flatMap((c) =>
    c.modules.flatMap((m) =>
      m.lessons.flatMap((l) => l.exercises.map(({ file, data }) => ({ file, data }))),
    ),
  );

/** Verification tasks of `check --run`, in the order authors should see them. */
export function createGoRunCheck(runner: Runner): RunCheckLanguage {
  return {
    tasks: (first) => {
      const files = new Map(
        first.source.courses.flatMap((c) =>
          c.modules.flatMap((m) => m.lessons.map((l) => [l.meta.data.id, l.mdxFile] as const)),
        ),
      );
      const examples = [...first.lessons].flatMap(([lessonId, compiled]) =>
        collectExamples(compiled.tree).flatMap((node) => {
          const props = node.props;
          const id = typeof props['id'] === 'string' ? props['id'] : '';
          const code = typeof props['code'] === 'string' ? props['code'] : null;
          return code === null
            ? []
            : [
                {
                  file: files.get(lessonId) ?? lessonId,
                  id: `${lessonId}#${id}`,
                  code,
                  expectError: props['expectError'] === true,
                },
              ];
        }),
      );
      const tasks: RunTask[] = examples.map((job) => ({
        kind: 'example',
        id: job.id,
        file: job.file,
        type: 'RunnableExample',
        verify: () => verifyExample(runner, job),
      }));
      for (const { file, data } of exercisesOf(first)) {
        const verify = () => {
          if (data.type === 'predict_output') return verifyPredict(runner, data);
          if ((CODE_TYPES as readonly string[]).includes(data.type))
            return verifyCode(runner, data);
          if (data.type === 'find_bug_line') return verifyFindBug(runner, data);
          if (data.type === 'parsons') return verifyParsons(runner, data);
          return Promise.resolve(skip());
        };
        tasks.push({
          kind: 'exercise',
          id: data.id,
          file,
          type: data.type,
          ...(data.type === 'predict_output' ? { spec: data.spec } : {}),
          verify,
        });
      }
      return tasks;
    },
  };
}

/** Counts for the CLI summary, from the checked items. */
export function runCheckStats(items: readonly RunCheckItem[]): RunCheckStats {
  const passes = (list: readonly RunCheckItem[]) =>
    list.filter((i) => i.outcome.status === 'pass').length;
  const exercises = items.filter((i) => i.kind === 'exercise');
  const byType = (types: readonly string[]) => exercises.filter((i) => types.includes(i.type));
  const examples = items.filter((i) => i.kind === 'example');
  return {
    examples: examples.length,
    passed: passes(examples),
    predicts: byType(['predict_output']).length,
    predictsPassed: passes(byType(['predict_output'])),
    codeExercises: byType(CODE_TYPES).length,
    codeExercisesPassed: passes(byType(CODE_TYPES)),
    findBugs: byType(['find_bug_line']).length,
    findBugsPassed: passes(byType(['find_bug_line'])),
    parsons: byType(['parsons']).length,
    parsonsPassed: passes(byType(['parsons'])),
  };
}

export interface RunCheckStats {
  examples: number;
  passed: number;
  /** predict_output exercises run, and how many got an answer key. */
  predicts: number;
  predictsPassed: number;
  /** code exercises checked, and how many passed. */
  codeExercises: number;
  codeExercisesPassed: number;
  /** find_bug_line exercises run, and how many passed. */
  findBugs: number;
  findBugsPassed: number;
  /** parsons exercises checked, and how many passed. */
  parsons: number;
  parsonsPassed: number;
}
