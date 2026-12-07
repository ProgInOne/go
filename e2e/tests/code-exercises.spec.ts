import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { expectNoA11yViolations } from './fixtures.ts';

/**
 * Go code exercises on their own server (playwright.config.ts `E2E_CODE_URL`, content overlay
 * fixtures/code): predict_output graded against the build-time run, implement_function graded by
 * the server running the learner's code with the real Go (G-003), and the find_bug_line and
 * parsons renderers (G-006). CI installs `.go-version`.
 */

const URL = process.env['E2E_CODE_URL'] ?? '';
const LESSON = '/learn/go-basics.start.write-code';
const P = 'go-basics.start.write-code.';

test.use({ baseURL: URL });
test.describe.configure({ mode: 'serial', timeout: 180_000 });

async function api(
  page: Page,
  request: APIRequestContext,
  method: 'GET' | 'PATCH',
  path: string,
  data?: object,
) {
  const token = (await page.locator('meta[name="proginone-token"]').getAttribute('content')) ?? '';
  const res = await request.fetch(new globalThis.URL(`/api/v1${path}`, page.url()).href, {
    method,
    headers: { 'x-proginone-token': token },
    ...(data ? { data } : {}),
  });
  expect(res.ok()).toBe(true);
  return (await res.json()) as Record<string, unknown>;
}

async function typeCode(page: Page, code: string) {
  const editor = page.getByRole('textbox', { name: '코드 편집 (main.go)' });
  await editor.click();
  await page.keyboard.press('ControlOrMeta+a');
  await page.keyboard.insertText(code);
}

test('predicts output and writes Go code graded by the server', async ({ page, request }) => {
  await page.goto('/settings/go');
  const toolchain = await api(page, request, 'GET', '/go/toolchain');
  test.skip(toolchain['status'] !== 'ok' && !process.env['CI'], 'Go is not installed here');
  expect(toolchain['status'], 'CI installs Go for this job').toBe('ok');
  await api(page, request, 'PATCH', '/learner', { onboarded: true });

  await page.goto(LESSON);
  await page.getByRole('link', { name: '연습 시작' }).click();
  const main = page.getByRole('main');
  const progress = page.getByRole('navigation', { name: '연습 진행' });
  await expect(progress).toBeVisible();
  const total = await progress.getByRole('button').count();
  expect(total).toBe(6);

  const seen: string[] = [];
  for (let n = 0; n < total; n++) {
    const id = (
      (await page.locator('.practice-layout').getAttribute('data-exercise-id')) ?? ''
    ).replace(P, '');
    seen.push(id);
    switch (id) {
      case 'predict-lines':
        // One of two lines right: partial, with the wrong line pointed out.
        await main.getByLabel('예상한 출력').fill('합계:7\n끝');
        await page.keyboard.press('ControlOrMeta+Enter');
        await expect(main.getByRole('heading', { name: '부분 정답이에요.' })).toBeVisible();
        await expect(main.getByText('1번째 줄이 실제 출력과 달라요.')).toBeVisible();
        await main.getByRole('button', { name: '다시 풀기' }).click();
        await main.getByLabel('예상한 출력').fill('합계: 7\n끝');
        await page.keyboard.press('ControlOrMeta+Enter');
        break;
      case 'predict-unused':
        await main.locator('label', { hasText: '컴파일 오류가 난다' }).click();
        await page.keyboard.press('ControlOrMeta+Enter');
        break;
      case 'implement-add':
        await expect(main.getByText('Add(3, 4)의 결과가 7')).toBeVisible();
        await expect(main.getByText('숨겨진 사례 2')).toBeVisible();
        // The starter as is: both cases fail; the hidden case shows no values.
        await main
          .getByRole('button', { name: /확실해요|제출/ })
          .first()
          .click();
        await expect(main.getByRole('heading', { name: '정답이 아니에요.' })).toBeVisible({
          timeout: 90_000,
        });
        await expect(main.getByText('3000')).toHaveCount(0);
        await expectNoA11yViolations(page);
        await main.getByRole('button', { name: '다시 풀기' }).click();
        await typeCode(page, 'package main\n\nfunc Add(a, b int) int {\n\treturn a + b\n}\n');
        // The code is a draft of this item: it comes back after a reload.
        await expect(main.getByText('저장됨', { exact: true })).toBeVisible();
        await page.reload();
        await expect(page.getByRole('textbox', { name: '코드 편집 (main.go)' })).toContainText(
          'return a + b',
        );
        // A code exercise asks for confidence on the first submission only (web-kit 3b-3).
        await expect(main.getByRole('button', { name: /확실해요/ })).toHaveCount(0);
        await main.getByRole('button', { name: /^제출/ }).click();
        break;
      case 'program-greet':
        await typeCode(
          page,
          'package main\n\nimport "fmt"\n\nfunc main() {\n\tvar name string\n\tfmt.Scanln(&name)\n\tfmt.Println("안녕,", name)\n}\n',
        );
        await main.getByRole('button', { name: '실행', exact: true }).click();
        await expect(main.getByLabel('표준 출력')).toHaveText('안녕, 고퍼', { timeout: 90_000 });
        await main.getByRole('button', { name: /확실해요/ }).click();
        break;
      case 'find-sum': {
        // Each option is a label around a visually hidden radio: click the line as a user does.
        const pick = (name: string) =>
          main
            .locator('label')
            .filter({ has: page.getByRole('radio', { name, exact: true }) })
            .click();
        // The line alone is half right; the cause completes it. The code has no run button.
        await expect(main.getByRole('button', { name: '실행', exact: true })).toHaveCount(0);
        await pick('7번 줄: for i := 1; i < 3; i++ {');
        await expect(main.getByText('줄과 원인을 골라 주세요')).toBeVisible();
        await pick('합계를 0에서 시작해서요.');
        await page.keyboard.press('ControlOrMeta+Enter');
        await expect(main.getByText('줄은 맞았지만 원인 설명이 맞지 않아요.')).toBeVisible();
        await main.getByRole('button', { name: '다시 풀기' }).click();
        await pick('7번 줄: for i := 1; i < 3; i++ {');
        await pick('반복 조건이 3을 빼먹어요.');
        await expectNoA11yViolations(page);
        await page.keyboard.press('ControlOrMeta+Enter');
        break;
      }
      case 'order-print': {
        const blocks = main.getByRole('region', { name: '코드 조각' });
        for (const code of [
          'package main',
          'import "fmt"',
          'func main() {',
          'fmt.Println(2)',
          'fmt.Println(1)',
          '}',
        ]) {
          await blocks.getByRole('button', { name: code, exact: true }).click();
        }
        // Indented by braces; then fix the order with the keyboard (Alt+↑ on the 5th line).
        const answer = main.getByRole('listbox', { name: '내 답안' });
        await expect(answer.getByRole('option').nth(3).locator('code')).toHaveText(
          '    fmt.Println(2)',
        );
        await answer.getByRole('option').nth(4).click();
        await answer.press('Alt+ArrowUp');
        await expect(answer.getByRole('option').nth(3).locator('code')).toHaveText(
          '    fmt.Println(1)',
        );
        await expectNoA11yViolations(page);
        await main
          .getByRole('button', { name: /확실해요|제출/ })
          .first()
          .click();
        break;
      }
      default:
        throw new Error(`unexpected exercise ${id}`);
    }
    await expect(main.getByRole('heading', { name: /정답이에요/ })).toBeVisible({
      timeout: 90_000,
    });
    await main
      .getByRole('button', { name: /다음 문제|결과 보기/ })
      .first()
      .click();
  }
  expect(seen.sort()).toEqual([
    'find-sum',
    'implement-add',
    'order-print',
    'predict-lines',
    'predict-unused',
    'program-greet',
  ]);
  await expect(page.getByRole('region', { name: /마쳤어요/ })).toBeVisible();
});
