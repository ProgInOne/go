import { readFileSync, writeFileSync } from 'node:fs';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkContent, runCheck, type RunCheckResult } from '@proginone/content-kit';
import { createGoRunner, findGoToolchain, type GoRunner } from '@proginone/go-runner';
import { beforeAll, describe, expect, it } from 'vitest';
import { createGoLanguage, GO_LANGUAGE } from './language.ts';
import { runCheckStats, type RunCheckStats } from './run-check.ts';
import { FIXTURE_BLOCKS, LESSON_MDX, lessonMdx, writeContent } from './test/fixture.ts';

const lookup = await findGoToolchain();
if (lookup.status !== 'ok' && process.env['CI']) throw new Error('CI needs Go for run-check');

const example = (id: string, code: string, extra = '') =>
  `<RunnableExample id="${id}" lang="go"${extra}>\n\n\`\`\`go\n${code}\n\`\`\`\n\n</RunnableExample>`;

const GOOD = 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("합계:", 3+4)\n}';
const UNFORMATTED = 'package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println(1)\n}';
const UNUSED = 'package main\n\nfunc main() {\n\tx := 1\n}';
const PANICS = 'package main\n\nfunc main() {\n\tvar a []int\n\t_ = a[1]\n}';

const failedMessages = (result: RunCheckResult) =>
  result.items
    .filter((item) => item.outcome.status === 'fail')
    .flatMap((item) => item.outcome.messages);

/** Runs `check --run` on the fixture with the real Go. */
async function runFixture(root: string, frozen = false) {
  const result = await runCheck(root, {
    language: createGoLanguage(runner),
    ...(frozen ? { frozen } : {}),
  });
  const stats: RunCheckStats = runCheckStats(result.items);
  return { result, stats, messages: failedMessages(result) };
}

let runner: GoRunner;

/** Lesson examples run with the real Go (G-002). */
describe.skipIf(lookup.status !== 'ok')('run check', () => {
  beforeAll(async () => {
    if (lookup.status !== 'ok') return;
    runner = createGoRunner({
      toolchain: lookup.toolchain,
      dataDir: await mkdtemp(join(tmpdir(), 'run-check-')),
    });
    await runner.prewarm();
  }, 180_000);

  async function check(examples: string) {
    const root = writeContent((files) => {
      files[LESSON_MDX] = lessonMdx({ ...FIXTURE_BLOCKS, examples });
    });
    const first = checkContent(root, { language: GO_LANGUAGE });
    expect(first.diagnostics.items.filter((d) => d.level === 'error')).toEqual([]);
    return runFixture(root);
  }

  it('passes formatted examples that run, and expectError examples that do not compile', async () => {
    const { stats, messages } = await check(
      `${example('sum', GOOD)}\n\n${example('unused', UNUSED, ' expectError')}`,
    );
    expect(messages).toEqual([]);
    expect(stats).toMatchObject({ examples: 2, passed: 2 });
  });

  it('reports code gofmt would change, compile errors, panics and wrong expectError marks', async () => {
    const { stats, messages } = await check(
      [
        example('spaces', UNFORMATTED),
        example('unused', UNUSED),
        example('panics', PANICS),
        example('fine', GOOD, ' expectError'),
      ].join('\n\n'),
    );
    expect(stats).toMatchObject({ examples: 4, passed: 0 });
    expect(messages).toEqual([
      expect.stringMatching(
        /^<RunnableExample id="spaces">: gofmt 형식이 아닙니다\(코드 6번째 줄부터\)\. gofmt로 정리한 코드를 쓰세요$/,
      ),
      expect.stringMatching(
        /^<RunnableExample id="unused">: 컴파일 오류가 납니다\. 의도한 오류라면 expectError를 표시하세요: \.\/main\.go:4:2: declared and not used: x$/,
      ),
      expect.stringMatching(
        /^<RunnableExample id="panics">: 오류 없이 끝나야 합니다\(panic, 종료 코드 2\): panic: runtime error: index out of range \[1\] with length 0$/,
      ),
      expect.stringMatching(/^<RunnableExample id="fine">: expectError로 표시했지만 컴파일됩니다/),
    ]);
  });

  describe('predict_output', () => {
    const PREDICT_YAML =
      'courses/go-basics/modules/01-start/lessons/01-first-program/exercises/002-predict.yaml';
    const predict = (spec: Record<string, unknown>, status = 'approved') =>
      writeContent((files) => {
        files[PREDICT_YAML] = {
          id: 'go-basics.start.first-program.predict-sum',
          type: 'predict_output',
          difficulty: 2,
          concepts: [{ id: 'go.basics.println', weight: 1 }],
          estimatedSeconds: 60,
          prompt: '무엇이 출력되나요?',
          spec,
          hints: ['a', 'b', 'c'],
          explanation: '설명',
          review:
            status === 'approved'
              ? { status, draftedBy: 'ai:claude', reviewedBy: 'ai:reviewer' }
              : { status, draftedBy: 'ai:claude' },
        };
      });
    const errorsOf = (root: string) =>
      checkContent(root, { language: GO_LANGUAGE })
        .diagnostics.items.filter((d) => d.file.includes('predict'))
        .map((d) => `${d.level} ${d.message}`);

    it('records the answer key from a real run, and check fills it in afterwards', async () => {
      const root = predict({ code: GOOD, answerKind: 'output' });
      expect(errorsOf(root)).toEqual([
        'error 실행 기대값이 아직 없습니다. pnpm content:check:run으로 계산하세요',
      ]);

      const first = await runFixture(root);
      expect(first.stats).toMatchObject({ predicts: 1, predictsPassed: 1 });
      expect(first.result.expectationsChanged).toBe(true);
      expect(
        JSON.parse(readFileSync(join(root, '.generated/predict-expected.json'), 'utf8')),
      ).toMatchObject({
        entries: {
          'go-basics.start.first-program.predict-sum': {
            expected: { kind: 'output', lines: ['합계: 7'] },
          },
        },
      });

      expect(errorsOf(root)).toEqual([]);
      const spec = checkContent(root, {
        language: GO_LANGUAGE,
      }).source.courses[0]?.modules[0]?.lessons[0]?.exercises.find(
        (x) => x.data.type === 'predict_output',
      )?.data.spec;
      expect(spec?.['expected']).toEqual({ kind: 'output', lines: ['합계: 7'] });

      // Unchanged: a frozen run passes. Changed code: check says the key is stale.
      const again = await runFixture(root, true);
      expect(again.result.expectationsChanged).toBe(false);
      const yaml = join(root, PREDICT_YAML);
      writeFileSync(yaml, readFileSync(yaml, 'utf8').replace('3+4', '3+5'));
      expect(errorsOf(root)).toEqual([
        expect.stringContaining('error 코드가 바뀌어 실행 기대값이 낡았습니다'),
      ]);
      const frozen = await runFixture(root, true);
      expect(frozen.result.diagnostics.items.map((d) => d.message)).toContainEqual(
        expect.stringContaining('최신이 아닙니다'),
      );
    });

    it('picks the choice that matches, compile errors included', async () => {
      const root = predict({
        code: UNUSED,
        answerKind: 'choice',
        choices: [
          { id: 'a', text: '1' },
          { id: 'b', text: '컴파일 오류가 난다', outcome: 'compile-error' },
        ],
      });
      const { stats } = await runFixture(root);
      expect(stats.predictsPassed).toBe(1);
      const spec = checkContent(root, {
        language: GO_LANGUAGE,
      }).source.courses[0]?.modules[0]?.lessons[0]?.exercises.find(
        (x) => x.data.type === 'predict_output',
      )?.data.spec;
      expect(spec?.['expected']).toEqual({ kind: 'choice', choiceId: 'b' });
    });

    it('rejects programs whose result depends on randomness', async () => {
      const code =
        'package main\n\nimport "fmt"\n\nfunc main() {\n\tm := map[int]bool{1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true}\n\tfor k := range m {\n\t\tfmt.Print(k)\n\t}\n}';
      const root = predict({ code, answerKind: 'output' }, 'draft');
      const { stats, messages } = await runFixture(root);
      expect(stats.predictsPassed).toBe(0);
      expect(messages).toContainEqual(expect.stringContaining('실행할 때마다 결과가 다릅니다'));
    });
  });

  describe('implement_function', () => {
    const CODE_YAML =
      'courses/go-basics/modules/01-start/lessons/01-first-program/exercises/003-implement.yaml';
    const implement = (spec: Record<string, unknown>) =>
      writeContent((files) => {
        files[CODE_YAML] = {
          id: 'go-basics.start.first-program.implement-add',
          type: 'implement_function',
          difficulty: 2,
          concepts: [{ id: 'go.basics.println', weight: 1 }],
          estimatedSeconds: 120,
          prompt: 'Add를 완성하세요.',
          spec,
          hints: ['a', 'b', 'c'],
          explanation: '설명',
          review: { status: 'draft', draftedBy: 'ai:claude' },
        };
      });
    const spec = {
      starter: 'package main\n\nfunc Add(a, b int) int {\n\treturn 0\n}',
      solution: 'package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}',
      entry: 'Add',
      checks: [{ id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] }],
    };
    const run = async (s: Record<string, unknown>) => {
      const root = implement(s);
      return runFixture(root);
    };

    it('passes when the solution passes and the starter does not', async () => {
      const { stats, messages } = await run(spec);
      expect(messages).toEqual([]);
      expect(stats).toMatchObject({ codeExercises: 1, codeExercisesPassed: 1 });
    });

    it('reports a failing solution, a starter that already passes, and unformatted code', async () => {
      const { messages } = await run({
        ...spec,
        starter: spec.solution,
        solution: 'package main\n\nfunc Add(a, b int) int {\n    return a - b\n}',
      });
      expect(messages).toEqual([
        expect.stringContaining('solution가 gofmt 형식이 아닙니다'),
        expect.stringContaining('모범 답안이 통과하지 못합니다(small)'),
        expect.stringContaining('시작 코드만으로 모든 사례를 통과합니다'),
      ]);
    });
  });

  describe('fix_bug', () => {
    it('reports buggy code that already passes every check', async () => {
      const root = writeContent((files) => {
        files[
          'courses/go-basics/modules/01-start/lessons/01-first-program/exercises/004-fix.yaml'
        ] = {
          id: 'go-basics.start.first-program.fix-add',
          type: 'fix_bug',
          difficulty: 2,
          concepts: [{ id: 'go.basics.println', weight: 1 }],
          estimatedSeconds: 120,
          prompt: '버그를 고치세요.',
          spec: {
            buggy: 'package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}',
            solution: 'package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}',
            entry: 'Add',
            checks: [{ id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] }],
            bugDescription: '결과가 이상해요.',
          },
          hints: ['a', 'b', 'c'],
          explanation: '설명',
          review: { status: 'draft', draftedBy: 'ai:claude' },
        };
      });
      const { messages } = await runFixture(root);
      expect(messages).toContainEqual(
        expect.stringContaining('버그가 있는 코드가 모든 사례를 통과합니다'),
      );
    });
  });

  describe('find_bug_line', () => {
    const code =
      'package main\n\nimport "fmt"\n\nfunc main() {\n\tsum := 0\n\tfor i := 1; i < 3; i++ {\n\t\tsum += i\n\t}\n\tfmt.Println(sum)\n}';
    const run = async (spec: Record<string, unknown>) => {
      const root = writeContent((files) => {
        files[
          'courses/go-basics/modules/01-start/lessons/01-first-program/exercises/005-find.yaml'
        ] = {
          id: 'go-basics.start.first-program.find-sum',
          type: 'find_bug_line',
          difficulty: 2,
          concepts: [{ id: 'go.basics.println', weight: 1 }],
          estimatedSeconds: 90,
          prompt: '버그가 있는 줄을 고르세요.',
          spec: {
            code,
            bugLines: [7],
            symptom: '6이 나와야 하는데 3이 나와요.',
            symptomCheck: { stdout: ['3'] },
            fixedCode: code.replace('i < 3', 'i <= 3'),
            ...spec,
          },
          hints: ['a', 'b', 'c'],
          explanation: '설명',
          review: { status: 'draft', draftedBy: 'ai:claude' },
        };
      });
      return runFixture(root);
    };

    it('passes when the buggy code shows the symptom and the fix runs clean', async () => {
      const { stats, messages } = await run({});
      expect(messages).toEqual([]);
      expect(stats).toMatchObject({ findBugs: 1, findBugsPassed: 1 });
    });

    it('reports a symptom the code does not show and a fix that still has it', async () => {
      const { messages } = await run({ symptomCheck: { stdout: ['4'] } });
      expect(messages).toEqual([
        expect.stringContaining('버그 코드가 symptomCheck와 다르게 동작합니다(실제: 출력 3)'),
      ]);
      const same = await run({ symptomCheck: { stdout: ['6'] } });
      expect(same.messages).toEqual([
        expect.stringContaining('버그 코드가 symptomCheck와 다르게'),
        expect.stringContaining('fixedCode에도 같은 증상이 나타납니다'),
      ]);
    });

    it('checks a panic symptom and a fix that panics too', async () => {
      const panics = 'package main\n\nfunc main() {\n\ts := []int{1, 2, 3}\n\tprintln(s[3])\n}';
      const { messages } = await run({
        code: panics,
        bugLines: [5],
        symptomCheck: { panic: 'index out of range' },
        fixedCode: panics.replace('s[3]', 's[4]'),
      });
      expect(messages).toEqual([expect.stringContaining('fixedCode가 정상으로 끝나지 않습니다')]);
    });
  });

  describe('parsons', () => {
    const lines = [
      { id: 'l0', code: 'package main' },
      { id: 'l1', code: 'import "fmt"' },
      { id: 'l2', code: 'func main() {' },
      { id: 'l3', code: 'price := 1000' },
      { id: 'l4', code: 'price = price + 300' },
      { id: 'l5', code: 'fmt.Println(price)' },
      { id: 'l6', code: '}' },
    ];
    const run = async (spec: Record<string, unknown>) => {
      const root = writeContent((files) => {
        files[
          'courses/go-basics/modules/01-start/lessons/01-first-program/exercises/006-order.yaml'
        ] = {
          id: 'go-basics.start.first-program.order-price',
          type: 'parsons',
          difficulty: 1,
          concepts: [{ id: 'go.basics.println', weight: 1 }],
          estimatedSeconds: 60,
          prompt: '줄을 순서대로 놓으세요.',
          spec: { lines, ...spec },
          hints: ['a', 'b', 'c'],
          explanation: '설명',
          review: { status: 'draft', draftedBy: 'ai:claude' },
        };
      });
      return runFixture(root);
    };

    it('passes when the correct order passes and a distractor fails', async () => {
      const { stats, messages } = await run({
        distractors: [{ id: 'd1', code: 'price := price + 300', replaces: 'l4' }],
        checks: [{ id: 'out', kind: 'stdout', text: '1300' }],
      });
      expect(messages).toEqual([]);
      expect(stats).toMatchObject({ parsons: 1, parsonsPassed: 1 });
    });

    it('reports a distractor the checks do not catch and a program that does not compile', async () => {
      const caught = await run({
        distractors: [{ id: 'd1', code: 'price += 300', replaces: 'l4' }],
        checks: [{ id: 'out', kind: 'stdout', text: '1300' }],
      });
      expect(caught.messages).toEqual([
        expect.stringContaining('방해 줄 d1를 l4 자리에 넣어도 모든 체크를 통과합니다'),
      ]);
      const order = await run({
        lines: lines.map((l) => (l.id === 'l3' ? { ...l, code: 'price := "a"' } : l)),
      });
      expect(order.messages).toEqual([
        expect.stringContaining('정답 순서의 코드가 컴파일되지 않습니다'),
      ]);
    });
  });

  describe('fill_blank', () => {
    const fill = (spec: Record<string, unknown>) =>
      writeContent((files) => {
        files[
          'courses/go-basics/modules/01-start/lessons/01-first-program/exercises/005-fill.yaml'
        ] = {
          id: 'go-basics.start.first-program.fill-add',
          type: 'fill_blank',
          difficulty: 2,
          concepts: [{ id: 'go.basics.println', weight: 1 }],
          estimatedSeconds: 60,
          prompt: '빈칸을 채우세요.',
          spec,
          hints: ['a', 'b', 'c'],
          explanation: '설명',
          review: { status: 'draft', draftedBy: 'ai:claude' },
        };
      });
    const codeSpec = {
      mode: 'code',
      template: 'package main\n\nfunc Add(a, b int) int {\n\treturn {{blank:sum}}\n}\n',
      entry: 'Add',
      blanks: [{ id: 'sum', accept: ['a + b'] }],
      checks: [{ id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] }],
    };

    it('grades code mode with the reference fill', async () => {
      const { stats, messages } = await runFixture(fill(codeSpec));
      expect(messages).toEqual([]);
      expect(stats).toMatchObject({ codeExercises: 1, codeExercisesPassed: 1 });
    });

    it('reports a reference fill that fails the checks', async () => {
      const { stats, messages } = await runFixture(
        fill({ ...codeSpec, blanks: [{ id: 'sum', accept: ['a - b'] }] }),
      );
      expect(messages).toEqual([
        expect.stringContaining('정답을 채운 코드가 통과하지 못합니다(small)'),
      ]);
      expect(stats).toMatchObject({ codeExercises: 1, codeExercisesPassed: 0 });
    });
  });
});
