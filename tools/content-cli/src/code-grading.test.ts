import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRunPlan, executeRunPlan, gradeSubmission } from '@proginone/exercise-kit';
import { createGoRunner, findGoToolchain, type GoRunner } from '@proginone/go-runner';
import { beforeAll, describe, expect, it, vi } from 'vitest';

// implement_function grading against the real Go (G-003): the exercise-kit harness and grader,
// executed the way the server and content:check:run execute them.

const lookup = await findGoToolchain();
if (lookup.status !== 'ok' && process.env['CI']) throw new Error('CI needs Go for these tests');

const MARKER = 'pio-test-marker-0123456789abcdef';

const ADD_STARTER = 'package main\n\nfunc Add(a, b int) int {\n\treturn 0\n}\n';
const ADD_SOLUTION = 'package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}\n';

const addSpec = {
  starter: ADD_STARTER,
  solution: ADD_SOLUTION,
  entry: 'Add',
  checks: [
    { id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] },
    { id: 'negative', kind: 'call', args: ['-2', '2'], want: ['0'] },
    { id: 'big', kind: 'call', args: ['1000', '2000'], want: ['3000'], hidden: true },
  ],
};

const divideSpec = {
  starter:
    'package main\n\nimport "errors"\n\nfunc Divide(a, b int) (int, error) {\n\treturn 0, errors.New("todo")\n}\n',
  solution:
    'package main\n\nimport "errors"\n\nfunc Divide(a, b int) (int, error) {\n\tif b == 0 {\n\t\treturn 0, errors.New("0으로 나눌 수 없어요")\n\t}\n\treturn a / b, nil\n}\n',
  entry: 'Divide',
  checks: [
    { id: 'ok', kind: 'call', args: ['7', '2'], want: ['3', 'nil'] },
    {
      id: 'zero',
      kind: 'call',
      args: ['1', '0'],
      want: ['0', 'errors.New("0으로 나눌 수 없어요")'],
    },
  ],
};

const programSpec = {
  starter: 'package main\n\nfunc main() {\n}\n',
  solution:
    'package main\n\nimport "fmt"\n\nfunc main() {\n\tvar name string\n\tfmt.Scanln(&name)\n\tfmt.Println("안녕,", name)\n}\n',
  checks: [
    { id: 'gopher', kind: 'stdout', stdin: '고퍼\n', text: '안녕, 고퍼' },
    { id: 'go', kind: 'stdout', stdin: 'Go\n', text: '안녕,', match: 'contains' },
  ],
};

// Every grade compiles Go code: a test that grades several answers can take over 5 s on a busy CI
// runner.
vi.setConfig({ testTimeout: 30_000 });

describe.skipIf(lookup.status !== 'ok')('implement_function with the real Go', () => {
  let runner: GoRunner;
  beforeAll(async () => {
    if (lookup.status !== 'ok') return;
    runner = createGoRunner({
      toolchain: lookup.toolchain,
      dataDir: await mkdtemp(join(tmpdir(), 'impl-')),
    });
    await runner.prewarm();
  }, 180_000);

  async function grade(spec: unknown, code: string, marker = MARKER) {
    const plan = buildRunPlan({
      typeId: 'implement_function',
      spec,
      answer: { code },
      purpose: 'grading',
    });
    const run = await executeRunPlan(
      plan,
      marker,
      (input) => runner.run(input),
      (source) => runner.analyze(source),
    );
    return gradeSubmission({ typeId: 'implement_function', spec, answer: { code }, run });
  }

  it('passes the solution and fails the starter, showing expected and actual for visible cases', async () => {
    expect(await grade(addSpec, ADD_SOLUTION)).toMatchObject({
      correct: true,
      score: 1,
      outcome: 'correct',
    });
    const wrong = await grade(addSpec, ADD_STARTER);
    expect(wrong).toMatchObject({ correct: false, engineApplicable: true });
    expect(wrong.checkResults).toEqual([
      expect.objectContaining({
        id: 'small',
        passed: false,
        reason: 'MISMATCH',
        detail: { expected: '7', actual: '0' },
      }),
      expect.objectContaining({ id: 'negative', passed: true }),
      expect.objectContaining({ id: 'big', passed: false, reason: 'MISMATCH', visible: false }),
    ]);
    expect(wrong.checkResults?.[2]).not.toHaveProperty('detail');
  });

  it('compares several results, errors included, in the function result types', async () => {
    expect(await grade(divideSpec, divideSpec.solution)).toMatchObject({ correct: true });
    const lazy = await grade(divideSpec, divideSpec.starter);
    expect(lazy.checkResults?.map((c) => c.passed)).toEqual([false, false]);
  });

  it('reports panics per case and keeps grading the other cases', async () => {
    const code =
      'package main\n\nfunc Add(a, b int) int {\n\tif a < 0 {\n\t\tpanic("음수")\n\t}\n\treturn a + b\n}\n';
    const graded = await grade(addSpec, code);
    expect(graded.checkResults?.map((c) => [c.id, c.passed, c.reason ?? null])).toEqual([
      ['small', true, null],
      ['negative', false, 'PANIC'],
      ['big', true, null],
    ]);
    expect(graded.checkResults?.[1]?.detail).toEqual({ actual: 'panic: 음수' });
  });

  it('explains compile errors without showing the harness', async () => {
    const graded = await grade(addSpec, 'package main\n\nfunc Add(a int) int {\n\treturn a\n}\n');
    expect(graded.correct).toBe(false);
    const message = graded.feedback.find((f) => f.code === 'COMPILE_ERROR')?.message ?? '';
    expect(message).toContain('Add 함수의 이름, 매개변수, 반환값');
    expect(message).not.toContain('zz_harness');
    expect(message).not.toContain('1000');
    const withMain = await grade(addSpec, `${ADD_SOLUTION}\nfunc main() {}\n`);
    expect(withMain.feedback.find((f) => f.code === 'COMPILE_ERROR')?.message).toContain(
      'main 함수 없이 Add 함수만',
    );
  });

  it('ignores result lines the learner prints without the secret marker', async () => {
    const forged =
      'package main\n\nimport "fmt"\n\nfunc Add(a, b int) int {\n\tfmt.Println(`{"id":"small","status":"ok","got":"7","want":"7","ok":true}`)\n\treturn 0\n}\n';
    const graded = await grade(addSpec, forged);
    expect(graded.checkResults?.[0]).toMatchObject({ id: 'small', passed: false });
  });

  it('stops endless loops at the time limit and reports it', async () => {
    const code = 'package main\n\nfunc Add(a, b int) int {\n\tfor {\n\t}\n}\n';
    const graded = await grade(addSpec, code);
    expect(graded.checkResults?.every((c) => c.reason === 'TIMEOUT')).toBe(true);
    expect(graded.feedback.map((f) => f.code)).toContain('TIMEOUT');
  }, 20_000);

  it('grades whole programs by their output for each standard input', async () => {
    expect(await grade(programSpec, programSpec.solution)).toMatchObject({ correct: true });
    const graded = await grade(
      programSpec,
      'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("안녕")\n}\n',
    );
    expect(graded.checkResults).toEqual([
      expect.objectContaining({
        id: 'gopher',
        passed: false,
        detail: { expected: '안녕, 고퍼', actual: '안녕' },
      }),
      expect.objectContaining({ id: 'go', passed: false }),
    ]);
  });

  it('checks how the code is written, not only what it prints (G-004)', async () => {
    const spec = {
      starter: 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("가격:")\n}\n',
      solution:
        'package main\n\nimport "fmt"\n\nfunc main() {\n\tprice := 1000\n\tprice = price + 300\n\tfmt.Println("가격:", price)\n}\n',
      checks: [
        { id: 'output', kind: 'stdout', text: '가격: 1300' },
        {
          id: 'how',
          kind: 'source',
          description: '`:=`로 만든 뒤 `=`로 값을 바꿈',
          require: [{ shortVarDecl: 'price' }, { assign: 'price' }],
          forbid: [{ stringLiteralContains: '1300' }, { numberLiteral: '1300' }],
        },
      ],
    };
    expect(await grade(spec, spec.solution)).toMatchObject({ correct: true });
    const hardcoded = await grade(
      spec,
      'package main\n\nimport "fmt"\n\n// price := 1\nfunc main() {\n\tfmt.Println("가격:", 1300)\n}\n',
    );
    expect(hardcoded.correct).toBe(false);
    expect(hardcoded.checkResults).toEqual([
      expect.objectContaining({ id: 'output', passed: true }),
      expect.objectContaining({
        id: 'how',
        passed: false,
        reason: 'SOURCE_MISSING',
        visible: true,
        detail: { expected: '`price :=`로 변수 선언' },
      }),
    ]);
    const loop = {
      ...addSpec,
      solution:
        'package main\n\nfunc Add(a, b int) int {\n\tfor i := 0; i < b; i++ {\n\t\ta++\n\t}\n\treturn a\n}\n',
      checks: [
        { id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] },
        {
          id: 'loop',
          kind: 'source',
          description: '`for` 반복문으로 더함',
          require: [{ for: true }],
          forbid: [{ binaryOp: '+' }],
        },
      ],
    };
    expect(await grade(loop, loop.solution)).toMatchObject({ correct: true });
    const plus = await grade(loop, ADD_SOLUTION);
    expect(plus.checkResults?.map((c) => [c.id, c.passed])).toEqual([
      ['small', true],
      ['loop', false],
    ]);
  });

  async function gradeAs(typeId: string, spec: unknown, code: string) {
    const plan = buildRunPlan({ typeId, spec, answer: { code }, purpose: 'grading' });
    const run = await executeRunPlan(
      plan,
      MARKER,
      (input) => runner.run(input),
      (source) => runner.analyze(source),
    );
    return gradeSubmission({ typeId, spec, answer: { code }, run });
  }

  it('grades fix_bug: the bug fails, the fix passes, a rewrite scores less (G-005)', async () => {
    const buggy =
      'package main\n\nfunc Sum(n int) int {\n\ttotal := 0\n\tfor i := 1; i < n; i++ {\n\t\ttotal += i\n\t}\n\treturn total\n}\n';
    const fixed = buggy.replace('i < n', 'i <= n');
    const spec = {
      buggy,
      solution: fixed,
      entry: 'Sum',
      checks: [{ id: 'three', kind: 'call', args: ['3'], want: ['6'] }],
      bugDescription: '1부터 n까지 더해야 하는데 결과가 n만큼 작게 나와요.',
      maxEditDistance: 4,
      bugMisconception: 'go.mc.off-by-one',
    };
    const still = await gradeAs('fix_bug', spec, buggy);
    expect(still).toMatchObject({ correct: false, misconceptionIds: ['go.mc.off-by-one'] });
    expect(await gradeAs('fix_bug', spec, fixed)).toMatchObject({ correct: true, score: 1 });
    const rewrite = 'package main\n\nfunc Sum(n int) int {\n\treturn n * (n + 1) / 2\n}\n';
    const rewritten = await gradeAs('fix_bug', spec, rewrite);
    expect(rewritten).toMatchObject({ correct: true, score: 0.8 });
    expect(rewritten.feedback.map((f) => f.code)).toContain('REWRITE_PENALTY');
  });

  it('checks that code compiles and how a program ends (compile and exit checks)', async () => {
    const spec = {
      starter: 'package main\n\nfunc main() {\n\tx := 1\n}\n',
      solution: 'package main\n\nimport "os"\n\nfunc main() {\n\tos.Exit(3)\n}\n',
      checks: [
        { id: 'builds', kind: 'compile' },
        { id: 'code', kind: 'exit', code: 3 },
      ],
    };
    const broken = await gradeAs('implement_function', spec, spec.starter);
    expect(broken.checkResults?.map((c) => [c.id, c.passed, c.reason ?? null])).toEqual([
      ['builds', false, 'COMPILE_ERROR'],
      ['code', false, 'COMPILE_ERROR'],
    ]);
    expect(await gradeAs('implement_function', spec, spec.solution)).toMatchObject({
      correct: true,
    });
    const zero = await gradeAs('implement_function', spec, 'package main\n\nfunc main() {}\n');
    expect(zero.checkResults?.[1]).toMatchObject({
      passed: false,
      reason: 'EXIT_CODE',
      detail: { expected: '종료 코드 3', actual: '종료 코드 0' },
    });

    const panicSpec = {
      starter: 'package main\n\nfunc main() {}\n',
      solution: 'package main\n\nfunc main() {\n\tvar a []int\n\t_ = a[0]\n}\n',
      checks: [{ id: 'boom', kind: 'exit', panics: true }],
    };
    const boom = await gradeAs('implement_function', panicSpec, panicSpec.solution);
    expect(boom).toMatchObject({ correct: true, engineApplicable: true });
  });

  it('runs fill_blank code mode, so equivalent answers pass (G-005)', async () => {
    const spec = {
      mode: 'code',
      template: 'package main\n\nfunc Add(a, b int) int {\n\treturn {{blank:sum}}\n}\n',
      entry: 'Add',
      blanks: [{ id: 'sum', accept: ['a + b'], misconceptionMap: { 'a - b': 'go.mc.minus' } }],
      checks: [{ id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] }],
    };
    const grade = async (blanks: Record<string, string>) => {
      const answer = { blanks };
      const plan = buildRunPlan({ typeId: 'fill_blank', spec, answer, purpose: 'grading' });
      const run = await executeRunPlan(plan, MARKER, (input) => runner.run(input));
      return gradeSubmission({ typeId: 'fill_blank', spec, answer, run });
    };
    expect(await grade({ sum: 'b + a' })).toMatchObject({ correct: true });
    expect(await grade({ sum: 'a - b' })).toMatchObject({
      correct: false,
      misconceptionIds: ['go.mc.minus'],
    });
  });
});
