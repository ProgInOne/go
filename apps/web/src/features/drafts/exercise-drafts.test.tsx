import { SETTINGS_DEFAULTS, type CodeDraft, type ExerciseView } from '@proginone/shared';
import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../test/render-app.tsx';
import {
  item,
  lesson,
  LESSON_ID,
  MCQ,
  mcqView,
  practiceSet,
  SET_ID,
} from '../../test/practice-fixtures.ts';
import {
  saveLocalDraft,
  SERVER_SAVE_DEBOUNCE_MS,
  type DraftSnapshot,
} from '@proginone/web-kit/drafts';

// Code exercise drafts in a practice set (JS D-062, D-063).

const ADD = `${LESSON_ID}.implement-add`;
const STARTER = 'package main\n\nfunc Add(a, b int) int {\n\treturn 0\n}\n';
const addView: ExerciseView = {
  category: 'production',
  difficulty: 2,
  lessonId: LESSON_ID,
  code: null,
  codeLanguage: null,
  estimatedSeconds: 120,
  hintCount: 0,
  openedHints: [],
  solutionViewed: false,
  writing: true,
  id: ADD,
  type: 'implement_function',
  prompt: '`Add`를 완성하세요.',
  publicSpec: {
    starter: STARTER,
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
    ],
  },
  requiresRun: true,
};

const set = practiceSet({
  items: [item(0, MCQ, 'mcq_single'), item(1, ADD, 'implement_function')],
});
const itemId = set.items[1]?.id ?? '';
const target = { kind: 'exercise', exerciseId: ADD } as const;
const files = (content: string) => [{ path: 'main.go', content }];
const serverDraft = (content: string, updatedAt: number, item: string | null): CodeDraft => ({
  kind: 'exercise',
  id: ADD,
  files: files(content),
  updatedAt,
  practiceSetItemId: item,
});
const snap = (content: string, updatedAt: number, item: string | null): DraftSnapshot => ({
  files: files(content),
  updatedAt,
  practiceSetItemId: item,
});

function api(draft: CodeDraft | null | 'error', puts: unknown[] = []) {
  return (method: string, path: string, body: unknown) => {
    if (path === '/settings') return { body: SETTINGS_DEFAULTS };
    if (path === '/go/toolchain') return { body: { status: 'missing', searched: [] } };
    if (path === `/lessons/${encodeURIComponent(LESSON_ID)}`) return { body: lesson };
    if (path === `/practice-sets/${SET_ID}`) return { body: set };
    if (path.startsWith(`/exercises/${encodeURIComponent(MCQ)}?`)) return { body: mcqView };
    if (path.startsWith(`/exercises/${encodeURIComponent(ADD)}?`)) return { body: addView };
    if (path === `/code-drafts/exercises/${encodeURIComponent(ADD)}`) {
      if (method === 'PUT') {
        puts.push(body);
        return {
          body: { applied: true, draft: { kind: 'exercise', id: ADD, ...(body as object) } },
        };
      }
      if (draft === 'error') {
        return {
          status: 500,
          body: { error: { code: 'INTERNAL', message: 'x', retryable: true } },
        };
      }
      return { body: { draft } };
    }
    return {
      status: 404,
      body: { error: { code: 'NOT_FOUND', message: '없음', retryable: false } },
    };
  };
}

const editorText = async () =>
  (await screen.findByRole('textbox', { name: '코드 편집 (main.go)' })).textContent;
const open = (draft: CodeDraft | null | 'error', puts?: unknown[]) =>
  renderApp(`/learn/${LESSON_ID}?mode=practice&set=${SET_ID}&i=2`, api(draft, puts));

beforeEach(() => {
  localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  localStorage.clear();
});

describe('code exercise drafts', () => {
  it('starts from the server draft written in this item (another browser, a cleared cache)', async () => {
    open(serverDraft('// 서버에 저장한 코드', 5, itemId));
    expect(await editorText()).toBe('// 서버에 저장한 코드');
  });

  it('prefers the newer browser draft over an older server draft', async () => {
    saveLocalDraft(target, snap('// 이 브라우저의 최신 코드', 9, itemId));
    open(serverDraft('// 서버의 예전 코드', 5, itemId));
    expect(await editorText()).toBe('// 이 브라우저의 최신 코드');
  });

  it('starts from the starter code in another item of the same exercise (review)', async () => {
    open(serverDraft('// 다른 세트에서 쓴 코드', 5, '01JD3Z8Q6V2K9M4T7R1X5W0ZZZ'));
    expect(await editorText()).toContain('return 0');
  });

  it('still opens when the server draft cannot be loaded', async () => {
    saveLocalDraft(target, snap('// 여기에만 있는 코드', 3, itemId));
    open('error');
    expect(await editorText()).toBe('// 여기에만 있는 코드');
  });

  it('saves "처음 코드로" as a draft of this item, shown beside the editor', async () => {
    const puts: unknown[] = [];
    saveLocalDraft(target, snap('// 고친 코드', 3, itemId));
    open(null, puts);
    expect(await editorText()).toBe('// 고친 코드');
    vi.useFakeTimers({ shouldAdvanceTime: true });
    act(() => {
      screen.getByRole('button', { name: '처음 코드로' }).click();
    });
    expect(screen.getByText('저장됨 · 이 브라우저')).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(SERVER_SAVE_DEBOUNCE_MS + 100);
    });
    expect(puts).toEqual([
      expect.objectContaining({ files: files(STARTER), practiceSetItemId: itemId }),
    ]);
    expect(await screen.findByText('저장됨')).toBeInTheDocument();
  });
});
