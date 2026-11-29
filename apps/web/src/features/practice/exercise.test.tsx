import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ExerciseRenderer,
  initialAnswer,
  isAnswerReady,
  notReadyReason,
  parsePublicSpec,
  type AnswerByType,
  type RenderableExercise,
  type RenderableTypeId,
} from './exercise.tsx';

afterEach(() => {
  vi.unstubAllGlobals();
});

const CODE = 'package main\n\nimport "fmt"\n\nfunc main() {\n\tfmt.Println("합계:", 3+4)\n}';

function Harness({ exercise, seen }: { exercise: RenderableExercise; seen: unknown[] }) {
  const [answer, setAnswer] = useState<AnswerByType[RenderableTypeId]>(() =>
    initialAnswer(exercise),
  );
  return (
    <>
      <ExerciseRenderer
        exercise={exercise}
        value={answer}
        onChange={(a) => {
          seen.push(a);
          setAnswer(a);
        }}
      />
      <p>{isAnswerReady(exercise, answer) ? '제출 가능' : notReadyReason(exercise)}</p>
    </>
  );
}

describe('predict_output in the web app', () => {
  it('parses only valid public specs', () => {
    expect(parsePublicSpec('predict_output', { code: CODE, answerKind: 'output' })).toEqual({
      typeId: 'predict_output',
      spec: { code: CODE, answerKind: 'output' },
    });
    expect(parsePublicSpec('predict_output', { code: CODE })).toBeNull();
    expect(parsePublicSpec('implement_function', {})).toBeNull();
  });

  it('takes a typed prediction under the program and its input', async () => {
    const exercise = parsePublicSpec('predict_output', {
      code: CODE,
      stdin: '고퍼\n',
      answerKind: 'output',
    });
    if (!exercise) throw new Error('spec');
    const seen: unknown[] = [];
    render(<Harness exercise={exercise} seen={seen} />);
    expect(screen.getByText('예상한 출력을 적어 주세요')).toBeInTheDocument();
    expect(screen.getByText('표준 입력')).toBeInTheDocument();
    await userEvent.setup().type(screen.getByLabelText('예상한 출력'), '합계: 7');
    expect(seen.at(-1)).toEqual({ output: '합계: 7' });
    expect(screen.getByText('제출 가능')).toBeInTheDocument();
  });

  it('offers the outcome choices as single-choice cards', async () => {
    const exercise = parsePublicSpec('predict_output', {
      code: CODE,
      answerKind: 'choice',
      choices: [
        { id: 'a', text: '`합계: 7`' },
        { id: 'b', text: '컴파일 오류가 난다' },
      ],
    });
    if (!exercise) throw new Error('spec');
    const seen: unknown[] = [];
    render(<Harness exercise={exercise} seen={seen} />);
    expect(screen.getByText('보기를 골라 주세요')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('radio', { name: /컴파일 오류가 난다/ }));
    expect(seen.at(-1)).toEqual({ choiceId: 'b' });
    expect(screen.getByText('제출 가능')).toBeInTheDocument();
  });
});

describe('implement_function in the web app', () => {
  const spec = {
    starter: 'package main\n\nfunc Add(a, b int) int {\n\treturn 0\n}\n',
    entry: 'Add',
    checks: [
      {
        id: 'small',
        kind: 'call',
        description: 'Add(3, 4)의 결과가 7',
        hidden: false,
        args: ['3', '4'],
        want: ['7'],
      },
      { id: 'big', kind: 'call', description: '숨겨진 사례 2', hidden: true },
    ],
  };

  it('starts from the starter code and lists the cases, hidden ones by name only', async () => {
    const exercise = parsePublicSpec('implement_function', spec);
    if (!exercise) throw new Error('spec');
    expect(initialAnswer(exercise)).toEqual({ code: spec.starter });
    expect(isAnswerReady(exercise, { code: '  ' })).toBe(false);
    // Go is ready: the toolchain query answers ok.
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              status: 'ok',
              version: 'go1.27.3',
              goBin: '/go/bin/go',
              minVersion: 'go1.22',
              contentVersion: 'go1.27.3',
              matchesContentVersion: true,
              searched: [],
            }),
            { headers: { 'content-type': 'application/json' } },
          ),
        ),
      ),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <Harness exercise={exercise} seen={[]} />
      </QueryClientProvider>,
    );
    expect(screen.getByText('Add(3, 4)의 결과가 7')).toBeInTheDocument();
    expect(screen.getByText('숨겨진 사례 2')).toBeInTheDocument();
    expect(screen.getByText('main', { selector: 'code' })).toBeInTheDocument();
    expect(await screen.findByRole('textbox', { name: '코드 편집 (main.go)' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '코드 작성' })).toHaveClass('workbench');
    expect(screen.getByText('제출 가능')).toBeInTheDocument();
  });

  it('rejects a public spec of the wrong shape', () => {
    expect(parsePublicSpec('implement_function', { starter: 1 })).toBeNull();
  });
});

describe('fix_bug in the web app', () => {
  it('starts from the buggy code and shows the symptom', () => {
    const exercise = parsePublicSpec('fix_bug', {
      buggy: 'package main\n\nfunc Add(a, b int) int {\n\treturn a - b\n}\n',
      entry: 'Add',
      bugDescription: '결과가 작아요.',
      checks: [{ id: 'small', kind: 'call', description: 'Add(3, 4)의 결과가 7', hidden: false }],
    });
    if (!exercise) throw new Error('spec');
    expect(initialAnswer(exercise)).toEqual({
      code: 'package main\n\nfunc Add(a, b int) int {\n\treturn a - b\n}\n',
    });
    expect(notReadyReason(exercise)).toBe('코드를 고쳐 주세요');
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('{}', { status: 404 }))),
    );
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <Harness exercise={exercise} seen={[]} />
      </QueryClientProvider>,
    );
    expect(screen.getByRole('note')).toHaveTextContent('버그 증상: 결과가 작아요.');
  });
});

describe('fill_blank in the web app', () => {
  it('puts a labelled input in each blank of the code', async () => {
    const exercise = parsePublicSpec('fill_blank', {
      mode: 'text',
      template: 'price {{blank:op}} 1000\nfmt.Println({{blank:arg}})',
      blanks: [{ id: 'op', width: 3 }, { id: 'arg' }],
    });
    if (!exercise) throw new Error('spec');
    const seen: unknown[] = [];
    render(<Harness exercise={exercise} seen={seen} />);
    expect(screen.getByText('빈칸을 모두 채워 주세요')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('빈칸 1'), ':=');
    await user.type(screen.getByLabelText('빈칸 2'), 'price');
    expect(seen.at(-1)).toEqual({ blanks: { op: ':=', arg: 'price' } });
    expect(screen.getByText('제출 가능')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '빈칸 채우기' })).toHaveTextContent('fmt.Println(');
  });
});

describe('find_bug_line in the web app', () => {
  it('picks a line and a cause from the read-only code', async () => {
    const exercise = parsePublicSpec('find_bug_line', {
      code: 'package main\n\nfunc main() {\n\tprintln(1 / 0)\n}',
      symptom: '실행하면 멈춰요.',
      causeOptions: [
        { id: 'zero', text: '0으로 나눠요.' },
        { id: 'print', text: '`println`을 써서요.' },
      ],
    });
    if (!exercise) throw new Error('spec');
    const seen: unknown[] = [];
    render(<Harness exercise={exercise} seen={seen} />);
    expect(screen.getByText('줄과 원인을 골라 주세요')).toBeInTheDocument();
    expect(screen.getByText('실행하면 멈춰요.')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('radio', { name: '4번 줄: println(1 / 0)' }));
    expect(screen.getByText('줄과 원인을 골라 주세요')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: '0으로 나눠요.' }));
    expect(seen.at(-1)).toEqual({ line: 4, causeId: 'zero' });
    expect(screen.getByText('제출 가능')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '2번 줄: 빈 줄' })).toBeInTheDocument();
  });
});

describe('parsons in the web app', () => {
  it('builds the answer with the keyboard and indents by braces', async () => {
    const exercise = parsePublicSpec('parsons', {
      blocks: [
        { id: 'b1', code: '}' },
        { id: 'b2', code: 'fmt.Println(1)' },
        { id: 'b3', code: 'func main() {' },
      ],
    });
    if (!exercise) throw new Error('spec');
    const seen: unknown[] = [];
    render(<Harness exercise={exercise} seen={seen} />);
    expect(screen.getByText('코드 조각을 답안에 놓아 주세요')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /func main\(\) \{/ }));
    await user.click(screen.getByRole('button', { name: /fmt\.Println\(1\)/ }));
    await user.click(screen.getByRole('button', { name: /^\}/ }));
    expect(seen.at(-1)).toEqual({ order: ['b3', 'b2', 'b1'] });
    const answer = screen.getByRole('listbox', { name: '내 답안' });
    const codes = screen.getAllByRole('option').map((o) => o.querySelector('code')?.textContent);
    expect(codes).toEqual(['func main() {', '    fmt.Println(1)', '}']);
    answer.focus();
    await user.keyboard('{Home}{ArrowDown}{Alt>}{ArrowUp}{/Alt}');
    expect(seen.at(-1)).toEqual({ order: ['b2', 'b3', 'b1'] });
    await user.keyboard('{Delete}');
    expect(seen.at(-1)).toEqual({ order: ['b3', 'b1'] });
    expect(screen.getByText('제출 가능')).toBeInTheDocument();
  });
});
