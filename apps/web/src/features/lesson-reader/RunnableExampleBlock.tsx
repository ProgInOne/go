import {
  ariaShortcut,
  FormatError,
  Kbd,
  matchExerciseShortcut,
  modKeyLabel,
  type CodeEditorHandle,
} from '@proginone/exercise-ui';
import type { CodeDraft } from '@proginone/shared';
import { Button } from '@proginone/ui';
import { AlignLeft, Pencil, Play, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useId, useRef, useState } from 'react';
import type { LessonComponentProps } from '@proginone/web-kit/language';
import { deleteExampleDraft, useSettings } from '@proginone/web-kit/api/queries';
import {
  clearLocalDraft,
  loadLocalDraft,
  pickDraft,
  useDraftSaver,
} from '@proginone/web-kit/drafts';
import { GO_DRAFT_PATH } from '../drafts/go-draft.ts';
import { runGo, useGoToolchain, type GoRunResponse } from '../go/api.ts';
import { compileErrorLines, RunOutput } from '../go/RunOutput.tsx';
import { ToolchainNotice } from '../go/ToolchainNotice.tsx';

const GoEditor = lazy(() => import('../go/GoEditor.tsx'));

/**
 * Lesson Go example the learner runs on the local server (G-002, `<RunnableExample lang="go">`).
 * With `predict`, the learner writes down the expected output before the first run. With
 * `editable`, "코드 수정" opens the Go editor (gofmt with ⇧⌥F or the button); "원래 코드로"
 * restores the lesson's code. With a `lessonId` the edited code is a draft (JS D-063): saved in
 * this browser and on the server, restored on reopen (the newer of the two), and "원래 코드로"
 * deletes it.
 */
export function RunnableExampleBlock({
  id,
  code: original,
  predict,
  allowSkip = true,
  editable = false,
  expectError = false,
  lessonId,
  serverDraft,
}: {
  id: string;
  code: string;
  predict: boolean;
  /** "예측 건너뛰기" link; hidden when the learner set predict-first to required. */
  allowSkip?: boolean;
  editable?: boolean;
  /** The example is meant to fail to compile; the output says so. */
  expectError?: boolean;
  /** Lesson of the example: edits are kept as drafts. */
  lessonId?: string;
  /** The server draft (undefined while loading or without drafts). */
  serverDraft?: CodeDraft | null | undefined;
}) {
  const toolchain = useGoToolchain();
  const autocomplete = useSettings().data?.['editor.autocomplete'] ?? false;
  const ready = toolchain.data?.status === 'ok';
  const target = { kind: 'example', lessonId: lessonId ?? '', exampleId: id } as const;
  const keepsDrafts = editable && lessonId !== undefined;
  const restoredCode = (server: CodeDraft | null | undefined) => {
    if (!keepsDrafts) return null;
    const draft = pickDraft([loadLocalDraft(target), server], null);
    return draft?.files[0]?.content ?? null;
  };
  const [code, setCode] = useState(() => restoredCode(serverDraft) ?? original);
  const [editing, setEditing] = useState(() => code !== original);
  const [touched, setTouched] = useState(false);
  const drafts = useDraftSaver(target, null);

  // The server draft arrives after the first render: use it unless the learner already typed
  // (adjusting state while rendering, not in an effect).
  const [seenServerDraft, setSeenServerDraft] = useState(serverDraft);
  if (serverDraft !== seenServerDraft) {
    setSeenServerDraft(serverDraft);
    const restored = touched ? null : restoredCode(serverDraft);
    if (restored !== null && restored !== code) {
      setCode(restored);
      setEditing(true);
    }
  }

  const changeCode = (next: string) => {
    setTouched(true);
    setCode(next);
    if (keepsDrafts) drafts.save([{ path: GO_DRAFT_PATH, content: next }]);
  };

  const resetCode = () => {
    setTouched(true);
    setCode(original);
    setEditing(false);
    setFormatNote(null);
    if (!keepsDrafts) return;
    drafts.discard();
    clearLocalDraft(target);
    deleteExampleDraft(lessonId, id).catch(() => undefined);
  };
  const [prediction, setPrediction] = useState('');
  const [skipped, setSkipped] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<GoRunResponse | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [formatNote, setFormatNote] = useState<string | null>(null);
  const editor = useRef<CodeEditorHandle>(null);
  const titleId = `example-${id}`;
  const predictionId = useId();

  const canRun = ready && (!predict || skipped || prediction.trim() !== '' || result !== null);

  const run = async () => {
    setRunning(true);
    setFailure(null);
    try {
      setResult(await runGo(code));
    } catch (e) {
      setFailure(e instanceof Error ? e.message : '실행하지 못했어요.');
    } finally {
      setRunning(false);
    }
  };

  const format = async () => {
    setFormatNote(null);
    try {
      await editor.current?.format();
    } catch (e) {
      setFormatNote(
        e instanceof FormatError
          ? `문법 오류가 있어서 정리하지 못했어요${e.line ? ` (${String(e.line)}번째 줄)` : ''}.`
          : '코드를 정리하지 못했어요.',
      );
    }
  };

  const expectedFailure =
    expectError && result?.phase === 'compile' && result.compile.reason === 'compile-error';

  return (
    <figure
      className="lesson-example"
      aria-labelledby={titleId}
      // ⌘Enter (Ctrl+Enter) runs the example from anywhere inside it.
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || matchExerciseShortcut(e) !== 'onSubmit') return;
        e.preventDefault();
        if (canRun && !running) void run();
      }}
    >
      <figcaption id={titleId} className="lesson-example__header">
        <span>예제 · Go</span>
        {predict && (
          <span className="font-normal text-fg-tertiary">실행 전에 결과를 예측해 보세요</span>
        )}
      </figcaption>
      {editing ? (
        <div className="lesson-example__editor">
          <Suspense
            fallback={
              <pre className="lesson-code m-0 rounded-none border-0">
                <code>{code}</code>
              </pre>
            }
          >
            <GoEditor
              ref={editor}
              autocomplete={autocomplete}
              value={code}
              onChange={changeCode}
              label="예제 코드 편집 (Go)"
              errorLines={compileErrorLines(result)}
              onFormatError={(e) => {
                setFormatNote(
                  `문법 오류가 있어서 정리하지 못했어요${e.line ? ` (${String(e.line)}번째 줄)` : ''}.`,
                );
              }}
            />
          </Suspense>
        </div>
      ) : (
        <pre className="lesson-code m-0 rounded-none border-0">
          <code>{code}</code>
        </pre>
      )}

      <div className="lesson-example__footer flex-col items-stretch gap-2">
        {predict && !result && (
          <div className="grid gap-1">
            <label htmlFor={predictionId} className="font-medium">
              예상한 출력
            </label>
            <textarea
              id={predictionId}
              rows={2}
              value={prediction}
              onChange={(e) => {
                setPrediction(e.target.value);
              }}
              className="rounded-md border border-(--color-border-input) bg-surface px-3 py-2 font-mono text-fg"
            />
          </div>
        )}
        <ToolchainNotice status={toolchain.data} />
        <div className="flex flex-wrap items-center justify-end gap-2">
          {editing && (
            <span className="mr-auto text-fg-tertiary type-small" role="status">
              {code === original ? '원래 코드' : (drafts.statusText ?? '수정한 코드')}
            </span>
          )}
          {editable && !editing && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Pencil size={16} />}
              onClick={() => {
                setEditing(true);
              }}
            >
              코드 수정
            </Button>
          )}
          {editing && ready && (
            <Button
              variant="ghost"
              size="sm"
              icon={<AlignLeft size={16} />}
              onClick={() => {
                void format();
              }}
            >
              gofmt로 정리
            </Button>
          )}
          {editing && (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={16} />} onClick={resetCode}>
              원래 코드로
            </Button>
          )}
          {predict && allowSkip && !result && !skipped && prediction.trim() === '' && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSkipped(true);
              }}
            >
              예측 건너뛰기
            </Button>
          )}
          <Button
            size="sm"
            icon={<Play size={16} />}
            loading={running}
            disabled={!canRun}
            aria-keyshortcuts={ariaShortcut('Enter')}
            onClick={() => {
              void run();
            }}
          >
            {result ? '다시 실행' : '실행'}
            <Kbd keys={[modKeyLabel(), 'Enter']} />
          </Button>
        </div>
        {formatNote && (
          <p className="m-0 text-fg-secondary type-small" role="status">
            {formatNote}
          </p>
        )}
      </div>

      {(result ?? failure) && (
        <div className="border-t border-line px-4 py-3" role="status" aria-live="polite">
          {failure && <p className="m-0 text-fg-secondary">{failure}</p>}
          {predict && result && prediction.trim() !== '' && (
            <p className="mb-2 text-fg-secondary type-small">
              내 예측:
              <span className="mt-1 block font-mono break-words whitespace-pre-wrap text-fg">
                {prediction.trim()}
              </span>
            </p>
          )}
          {expectedFailure && (
            <p className="mb-2 text-fg-secondary">
              이 예제는 컴파일 오류를 보여 주는 예제예요. 오류 메시지를 읽어 보세요.
            </p>
          )}
          {result && <RunOutput result={result} />}
        </div>
      )}
    </figure>
  );
}

/**
 * `<RunnableExample>` of a lesson (`WebLanguageKit.lessonComponents`). Only Go examples exist
 * here; content-cli rejects other languages, and anything else renders nothing.
 */
export function GoRunnableExample({ props: p, lesson }: LessonComponentProps) {
  const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
  if ((str(p['lang']) ?? 'go') !== 'go') return null;
  const id = str(p['id']) ?? '';
  return (
    <RunnableExampleBlock
      id={id}
      code={str(p['code']) ?? ''}
      predict={p['predict'] === true}
      allowSkip={lesson.allowSkip}
      // `editable` defaults to true, as in the JavaScript app.
      editable={p['editable'] !== false}
      expectError={p['expectError'] === true}
      lessonId={lesson.lessonId}
      serverDraft={
        lesson.exampleDrafts === undefined ? undefined : (lesson.exampleDrafts.get(id) ?? null)
      }
    />
  );
}
