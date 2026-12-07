import { SETTINGS_DEFAULTS, type AIStatusResponse, type ExerciseView } from '@proginone/shared';
import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../test/render-app.tsx';
import {
  item,
  lesson,
  LESSON_ID,
  mcqView,
  practiceSet,
  SET_ID,
} from '../../test/practice-fixtures.ts';
import { sseResponse } from '../../test/sse.ts';

// The tutor sees the Go code of a code exercise (`currentCode`, from `main.go`), although Go runs
// on the server and no run is attached (core web-kit, WebLanguageKit `run`).

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const ADD = `${LESSON_ID}.implement-add`;
const STARTER = 'package main\n\nfunc Add(a, b int) int {\n\treturn 0\n}\n';
const addView: ExerciseView = {
  ...mcqView,
  category: 'production',
  id: ADD,
  type: 'implement_function',
  prompt: '`Add`를 완성하세요.',
  hintCount: 1,
  publicSpec: { starter: STARTER, entry: 'Add', checks: [] },
  requiresRun: true,
};
const set = practiceSet({ items: [item(0, ADD, 'implement_function')] });

const ready: AIStatusResponse = {
  provider: 'mock',
  status: { state: 'ready', planType: 'mock' },
  usage: null,
  pendingLogin: null,
};

function api(method: string, path: string) {
  if (path === '/settings') return { body: SETTINGS_DEFAULTS };
  if (path === '/ai/events') return sseResponse([['status', ready]]);
  if (path === '/ai/status') return { body: ready };
  if (path === '/go/toolchain') return { body: { status: 'missing', searched: [] } };
  if (path === `/lessons/${encodeURIComponent(LESSON_ID)}`) return { body: lesson };
  if (path === `/practice-sets/${SET_ID}`) return { body: set };
  if (path.startsWith(`/exercises/${encodeURIComponent(ADD)}?`)) return { body: addView };
  if (path === `/code-drafts/exercises/${encodeURIComponent(ADD)}`)
    return { body: { draft: null } };
  if (path.endsWith('/hints')) {
    return {
      body: { level: 1, text: '더하기 연산자를 떠올려 보세요.', hintCount: 1, remaining: 0 },
    };
  }
  if (method === 'POST' && path.endsWith('/ai-hint')) {
    return {
      body: {
        level: 1,
        hintMarkdown: '반환값을 보세요.',
        focusLine: null,
        checkQuestion: null,
        source: 'ai',
        fallbackCode: null,
      },
    };
  }
  return {
    status: 404,
    body: { error: { code: 'NOT_FOUND', message: '없음', retryable: false } },
  };
}

describe('the tutor and Go code', () => {
  it('sends main.go with an AI hint', async () => {
    const user = userEvent.setup();
    const { calls } = renderApp(`/learn/${LESSON_ID}?mode=practice&set=${SET_ID}&i=1`, api);
    await user.click(await screen.findByRole('button', { name: /힌트 1\/1 보기/ }));
    await user.click(await screen.findByRole('button', { name: 'AI에게 이 단계 다시 설명받기' }));
    await screen.findByRole('region', { name: 'AI 힌트 1단계' });
    expect(calls.find((c) => c.path.endsWith('/ai-hint'))?.body).toEqual({
      practiceSetItemId: set.items[0]?.id,
      currentCode: { 'main.go': STARTER },
    });
  });
});
