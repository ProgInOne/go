import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../../test/render-app.tsx';
import { lesson, LESSON_ID } from '../../test/practice-fixtures.ts';

// The lesson reader is web-kit's; this app gives it the Go `<RunnableExample>`
// (`GO_WEB_LANGUAGE.lessonComponents`).

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const CODE = 'package main\n\nfunc main() {}\n';

function api(example: Record<string, unknown>) {
  const withExample = {
    ...lesson,
    body: [...lesson.body, { type: 'component', name: 'RunnableExample', props: example }],
  };
  return (_method: string, path: string) => {
    if (path === '/settings') return { body: { theme: 'system' } };
    if (path === `/lessons/${encodeURIComponent(LESSON_ID)}`) return { body: withExample };
    if (path === `/lessons/${encodeURIComponent(LESSON_ID)}/example-drafts`) {
      return {
        body: {
          drafts: [
            {
              kind: 'example',
              id: 'hello',
              files: [{ path: 'main.go', content: '// 고친 코드' }],
              updatedAt: 5,
              practiceSetItemId: null,
            },
          ],
        },
      };
    }
    return {
      status: 404,
      body: { error: { code: 'NOT_FOUND', message: '없음', retryable: false } },
    };
  };
}

describe('Go examples in a lesson', () => {
  it('opens a lesson example from its server draft (JS D-063)', async () => {
    renderApp(`/learn/${LESSON_ID}`, api({ id: 'hello', lang: 'go', code: CODE }));
    expect(await screen.findByRole('textbox', { name: '예제 코드 편집 (Go)' })).toHaveTextContent(
      '// 고친 코드',
    );
  });

  it('renders nothing for an example in another language', async () => {
    renderApp(`/learn/${LESSON_ID}`, api({ id: 'hello', lang: 'js', code: 'console.log(1);' }));
    expect(await screen.findByRole('heading', { level: 1, name: lesson.title })).toBeVisible();
    expect(screen.queryByRole('textbox', { name: /예제 코드 편집/ })).not.toBeInTheDocument();
  });
});
