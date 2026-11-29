import { parseSpec, parsonsReferenceAnswer, type ParsonsSpec } from '@proginone/exercise-kit';
import { solutionViewSchema } from '@proginone/shared';
import { describe, expect, it } from 'vitest';
import { goAnswerView, goSolutionView } from './solution-view.ts';

const ADD_SOLUTION = 'package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}\n';
const PRINT = 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("합계:", 3+4)\n}';
const SUM = [
  'package main',
  '',
  'import "fmt"',
  '',
  'func main() {',
  '\tsum := 0',
  '\tfor i := 1; i < 3; i++ {',
  '\t\tsum += i',
  '\t}',
  '\tfmt.Println(sum)',
  '}',
  '',
].join('\n');

const RAW: Record<string, unknown> = {
  predict_output: {
    code: PRINT,
    answerKind: 'output',
    expected: { kind: 'output', lines: ['합계: 7'] },
    misconceptionByAnswer: { '합계: 3+4': 'go.mc.expr-printed-as-text' },
  },
  fill_blank: {
    template: 'package main\n\nfunc main() {\n\tprice {{blank:op}} 1000\n\t_ = price\n}',
    blanks: [{ id: 'op', accept: [':=', 'secret-alt'], misconceptionMap: { '=': 'go.mc.assign' } }],
  },
  find_bug_line: {
    code: SUM,
    bugLines: [7],
    symptom: '1부터 3까지 더하면 6이어야 하는데 3이 나와요.',
    symptomCheck: { stdout: ['3'] },
    fixedCode: SUM.replace('i < 3', 'i <= 3'),
    causeOptions: [
      { id: 'bound', text: '반복 조건이 3을 빼먹어요.', correct: true },
      { id: 'init', text: '`sum`을 0으로 시작해서요.', misconception: 'go.mc.zero-value' },
    ],
  },
  parsons: {
    lines: [
      { id: 'l1', code: 'func main() {' },
      { id: 'l2', code: 'price := 1000' },
      { id: 'l3', code: 'fmt.Println(price)' },
      { id: 'l4', code: '}' },
    ],
    distractors: [{ id: 'd1', code: 'price = 1000', replaces: 'l2', misconception: 'go.mc.x' }],
  },
  implement_function: {
    starter: 'package main\n\nfunc Add(a, b int) int {\n\treturn 0\n}\n',
    solution: ADD_SOLUTION,
    entry: 'Add',
    checks: [
      { id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] },
      { id: 'big', kind: 'call', args: ['1000', '2000'], want: ['3000'], hidden: true },
    ],
  },
  fix_bug: {
    buggy: 'package main\n\nfunc Add(a, b int) int {\n\treturn a - b\n}\n',
    solution: ADD_SOLUTION,
    entry: 'Add',
    checks: [{ id: 'small', kind: 'call', args: ['3', '4'], want: ['7'] }],
    bugDescription: '더하기를 해야 하는데 결과가 작아요.',
  },
};

const spec = (type: string, raw: unknown = RAW[type]) => parseSpec(type, raw);
const view = (type: string, raw?: unknown) => goSolutionView(type, spec(type, raw));
const mine = (type: string, answer: unknown) => goAnswerView(type, spec(type), answer);

describe('goSolutionView', () => {
  it.each(Object.keys(RAW))('%s: a non-empty view in the shared schema', (type) => {
    const v = view(type);
    expect(solutionViewSchema.safeParse(v).success).toBe(true);
    expect(v?.kind).not.toBe('none');
  });

  it('never shows hidden checks, accepted alternatives or misconception maps', () => {
    const all = JSON.stringify(Object.keys(RAW).map((t) => view(t)));
    for (const secret of ['3000', 'secret-alt', 'go.mc.', 'misconception', 'price = 1000']) {
      expect(all).not.toContain(secret);
    }
  });

  it('shows the predicted output from the build-time run, or the right outcome', () => {
    expect(view('predict_output')).toEqual({ kind: 'console', lines: ['합계: 7'] });
    const choice = {
      code: PRINT,
      answerKind: 'choice',
      choices: [
        { id: 'a', text: '합계: 7' },
        { id: 'c', text: '컴파일 오류가 난다', outcome: 'compile-error' },
      ],
      expected: { kind: 'choice', choiceId: 'c' },
    };
    expect(view('predict_output', choice)).toEqual({
      kind: 'choice',
      choiceId: 'c',
      text: '컴파일 오류가 난다',
    });
    // Without the build-time answer key there is nothing to show.
    expect(
      view('predict_output', { ...(RAW['predict_output'] as object), expected: null }),
    ).toEqual({ kind: 'none' });
  });

  it('shows the first accepted fill, the bug line with its cause, and Go code as main.go', () => {
    expect(view('fill_blank')).toEqual({ kind: 'blanks', blanks: [{ id: 'op', answer: ':=' }] });
    expect(view('find_bug_line')).toEqual({
      kind: 'text',
      text: '7번 줄이에요. 이유: 반복 조건이 3을 빼먹어요.',
    });
    expect(view('implement_function')).toEqual({
      kind: 'files',
      files: [{ path: 'main.go', content: ADD_SOLUTION }],
    });
    expect(view('fix_bug')).toEqual({
      kind: 'files',
      files: [{ path: 'main.go', content: ADD_SOLUTION }],
    });
    // Parsons: the correct order, indented by brace depth like the learner's answer.
    expect(view('parsons')).toEqual({
      kind: 'files',
      files: [
        {
          path: 'main.go',
          content: 'func main() {\n\tprice := 1000\n\tfmt.Println(price)\n}\n',
        },
      ],
    });
  });

  it('leaves the common and unknown types to server-kit', () => {
    expect(goSolutionView('mcq_single', {})).toBeUndefined();
    expect(goSolutionView('web_task', {})).toBeUndefined();
  });
});

describe('goAnswerView', () => {
  it("shows the learner's own answers", () => {
    expect(mine('predict_output', { output: '합계:7\n끝' })).toEqual({
      kind: 'console',
      lines: ['합계:7', '끝'],
    });
    expect(mine('fill_blank', { blanks: { op: '=' } })).toEqual({
      kind: 'blanks',
      blanks: [{ id: 'op', answer: '=' }],
    });
    expect(mine('find_bug_line', { line: 6, causeId: 'init' })).toEqual({
      kind: 'text',
      text: '6번 줄이라고 답했어요. 이유: `sum`을 0으로 시작해서요.',
    });
    expect(mine('implement_function', { code: 'package main\n' })).toEqual({
      kind: 'files',
      files: [{ path: 'main.go', content: 'package main\n' }],
    });
  });

  it('assembles a parsons answer from known blocks only', () => {
    const order = parsonsReferenceAnswer(spec('parsons') as ParsonsSpec).order;
    expect(mine('parsons', { order })).toEqual(view('parsons'));
    // Unknown block ids and non-strings are dropped.
    expect(mine('parsons', { order: ['nope', 42] })).toEqual({
      kind: 'files',
      files: [{ path: 'main.go', content: '\n' }],
    });
  });

  it('shows none for answers that lost their shape', () => {
    for (const type of Object.keys(RAW)) {
      if (type === 'fill_blank') continue;
      expect(mine(type, null)).toEqual({ kind: 'none' });
      expect(mine(type, { code: 1, output: 2, line: '7', order: 'x' })).toEqual({ kind: 'none' });
    }
    // fill_blank keeps its blanks, unanswered.
    expect(mine('fill_blank', { blanks: { op: 3, constructor: 'x' } })).toEqual({
      kind: 'blanks',
      blanks: [{ id: 'op', answer: null }],
    });
  });
});
