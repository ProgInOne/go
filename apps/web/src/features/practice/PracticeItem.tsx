import { GO_CHECK_LABELS } from '../go/messages.ts';
import {
  ConfidencePicker,
  FeedbackBanner,
  HintLadder,
  useExerciseShortcuts,
  type Confidence,
} from '@proginone/exercise-ui';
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
import {
  SETTINGS_DEFAULTS,
  isWithheldAttempt,
  type AssessmentAttemptResponse,
  type AttemptResponse,
  type CodeDraft,
  type ExerciseView,
  type OpenedHint,
  type PracticeItemView,
  type PracticeSetView,
  type Remediation,
  type SolutionResponse,
  type SubmitAttemptResponse,
} from '@proginone/shared';
import { Badge, Button, ErrorState, Skeleton } from '@proginone/ui';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Lock, RotateCcw, SkipForward } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ApiRequestError } from '@proginone/web-kit/api/client';
import {
  exerciseQuery,
  openHint,
  submitAttempt,
  useSettings,
  viewSolution,
} from '@proginone/web-kit/api/queries';
import {
  loadLocalDraft,
  pickDraft,
  useDraftSaver,
  useServerExerciseDraft,
} from '@proginone/web-kit/drafts';
import { GO_DRAFT_PATH } from '../drafts/go-draft.ts';
import { useActiveTime } from '@proginone/web-kit/practice/hooks';
import { Markdown } from '@proginone/web-kit/practice/Markdown';
import { TYPE_LABELS } from '../../language/web-language.ts';
import {
  ExerciseCode,
  feedbackResultOf,
  MasteryChangeList,
  ReportButton,
  SolutionContent,
} from '@proginone/web-kit/practice/parts';
import {
  adaptationNote,
  addedItemLabel,
  MisconceptionProgress,
  RemediationCard,
  remediationWhy,
} from './Relearning.tsx';
import { AiHint } from '@proginone/web-kit/tutor/AiHint';
import { AiMistakeExplanation } from '@proginone/web-kit/tutor/AiMistakeExplanation';
import { SELECTABLE_ATTR } from '@proginone/web-kit/tutor/selection';
import { useSuggestHelp, useTutorScope } from '@proginone/web-kit/tutor/TutorContext';

type Answer = AnswerByType[RenderableTypeId];

export interface PracticeItemProps {
  set: PracticeSetView;
  item: PracticeItemView;
  /** 0-based position in the set. */
  index: number;
  /** Review sets hide the concept until the answer is graded (interleaving, ui-ux.md 복습 화면). */
  hideConceptUntilGraded: boolean;
  /** Move focus to the prompt heading on mount (problem change, ui-ux.md 포커스 관리). */
  autoFocus?: boolean;
  /** Ask for confidence on submission (setting, default on). */
  askConfidence?: boolean;
  /** Assessment items answer with the withheld shape (no outcome until the set ends). */
  onAnswered: (res: SubmitAttemptResponse) => void;
  onNavigate: (index: number) => void;
  /** Next pending item after this one, or null when every other item is answered. */
  nextPending: number | null;
  onShowSummary: () => void;
  /** Session heading for the tutor drawer header, e.g. "첫 프로그램 연습". */
  contextTitle?: string;
  /** Relearning suggestion to show above the problem (ui-ux.md 재학습 유도). */
  remediation?: Remediation | null;
  onFollowRemediation?: () => void;
  onDismissRemediation?: () => void;
  /** Records a skip (`POST …/skip`); without it "건너뛰기" only moves on. */
  onSkip?: () => Promise<void>;
  /** Worked example stage of an appended item ("풀이 예제 1/3"). */
  workedExample?: { stage: number; of: number } | null;
}

/** One practice set item: the exercise, submission, feedback and hints (ui-ux.md 실습 모드). */
export function PracticeItem(props: PracticeItemProps) {
  const query = useQuery(exerciseQuery(props.item.exerciseId, props.item.id));
  // Code exercises wait for the server draft too (JS D-062): the editor starts from it.
  const isCode = query.data !== undefined && CODE_TYPES.has(query.data.type);
  const serverDraft = useServerExerciseDraft(props.item.exerciseId, isCode);
  if (query.isPending || !serverDraft.ready) return <Skeleton variant="card" height={360} />;
  if (query.isError) {
    const e = query.error instanceof ApiRequestError ? query.error : null;
    return (
      <ErrorState
        variant="panel"
        title="문제를 불러오지 못했어요"
        description={e?.message ?? '잠시 후 다시 시도해 주세요.'}
        code={e?.code ?? 'INTERNAL'}
        action={<Button onClick={() => void query.refetch()}>다시 시도</Button>}
      />
    );
  }
  const exercise = parsePublicSpec(query.data.type, query.data.publicSpec);
  if (!exercise) {
    return (
      <ErrorState
        variant="panel"
        title="이 문제를 표시할 수 없어요"
        description="이 버전에서 지원하지 않는 문제 형식이에요. 건너뛰고 다음 문제를 풀어 주세요."
        code="EXERCISE_UNSUPPORTED"
      />
    );
  }
  return (
    <ItemWorkspace
      {...props}
      view={query.data}
      exercise={exercise}
      serverDraft={serverDraft.draft}
    />
  );
}

/** Types whose answer is Go code in the editor (`{ code }`); they keep drafts (server `drafts`). */
const CODE_TYPES: ReadonlySet<string> = new Set(['implement_function', 'fix_bug']);

function errorText(e: unknown): string {
  if (e instanceof ApiRequestError) return e.message;
  return '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.';
}

function ItemWorkspace({
  set,
  item,
  index,
  hideConceptUntilGraded,
  autoFocus = false,
  askConfidence = true,
  onAnswered,
  onNavigate,
  nextPending,
  onShowSummary,
  contextTitle,
  remediation = null,
  onFollowRemediation,
  onDismissRemediation,
  onSkip,
  workedExample = null,
  view,
  exercise,
  serverDraft,
}: PracticeItemProps & {
  view: ExerciseView;
  exercise: RenderableExercise;
  serverDraft: CodeDraft | null;
}) {
  const promptId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isCode = CODE_TYPES.has(exercise.typeId);
  const draftTarget = { kind: 'exercise', exerciseId: view.id } as const;
  // The newest draft written in this item (browser or server); a review of the same exercise in
  // another item starts from the starter code.
  const [answer, setAnswer] = useState<Answer>(() => {
    const draft = isCode ? pickDraft([loadLocalDraft(draftTarget), serverDraft], item.id) : null;
    const code = draft?.files[0]?.content;
    return code === undefined ? initialAnswer(exercise) : { code };
  });
  const drafts = useDraftSaver(draftTarget, item.id);
  const changeAnswer = (next: Answer) => {
    setAnswer(next);
    if (isCode && next !== null && typeof next === 'object' && 'code' in next) {
      drafts.save([{ path: GO_DRAFT_PATH, content: next.code }]);
    }
  };
  const [result, setResult] = useState<AttemptResponse | null>(null);
  // An assessment in progress: hints, the solution and the tutor are locked, each item takes one
  // submission and its result is withheld until the end (learning-engine.md#단원-평가-세트).
  const assessment = set.kind === 'assessment' && set.status === 'active';
  const [submitted, setSubmitted] = useState<AssessmentAttemptResponse | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hints, setHints] = useState<OpenedHint[]>(view.openedHints);
  const [hintPending, setHintPending] = useState(false);
  const [solution, setSolution] = useState<SolutionResponse | null>(null);
  const [attemptsHere, setAttemptsHere] = useState(item.attempts);
  const timing = useActiveTime();
  // 설정 > 학습 방식 (D-047). Defaults until the settings arrive.
  const settings = useSettings().data ?? SETTINGS_DEFAULTS;

  // What the tutor sees about this item: read when a question or AI hint is sent.
  const work = useRef({ answer });
  useEffect(() => {
    work.current = { answer };
  });
  useTutorScope(
    assessment
      ? null
      : {
          scopeType: 'exercise',
          scopeId: view.id,
          title: `${contextTitle ?? '연습'} · 문제 ${index + 1}`,
          lessonId: view.lessonId ?? undefined,
          exerciseId: view.id,
          practiceSetItemId: item.id,
          lastIncorrect: result !== null && result.attempt.outcome !== 'correct',
        },
  );

  // 선제 제안 (D-010, D-051): repeated failure (a relearning suggestion) or a confident wrong answer
  // marks the tutor button. Off with 설정 > 학습 방식 > 튜터 선제 제안; never in an assessment.
  const suggestHelp = useSuggestHelp();
  const proactive = settings['tutor.proactiveSuggestions'] && !assessment;
  useEffect(() => {
    if (remediation && proactive) suggestHelp();
  }, [remediation, proactive, suggestHelp]);

  // Problem change: focus the prompt heading (ui-ux.md 포커스 관리).
  useEffect(() => {
    if (autoFocus) headingRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on mount only
  }, []);
  const [skipping, setSkipping] = useState(false);
  const added = addedItemLabel(item.reason);

  const graded = result !== null || submitted !== null;
  const setOpen = (result?.set.status ?? submitted?.set.status ?? set.status) === 'active';
  /** Revisiting an assessment item answered earlier: nothing to show or resubmit. */
  const alreadySubmitted = assessment && submitted === null && item.status !== 'pending';
  const ready = isAnswerReady(exercise, answer);
  const ask = askConfidence && settings['practice.askConfidence'];
  // `hints.policy: 'after-attempt'`: the first hint waits for one submission here (the server
  // enforces it too). The easier relearning item opens hint 1 by itself, so it is exempt.
  const hintsWaitForTry =
    settings['hints.policy'] === 'after-attempt' &&
    attemptsHere === 0 &&
    hints.length === 0 &&
    item.reason !== 'remedial_easier';

  const submit = async (choice: Confidence | null) => {
    if (graded || submitting || set.status !== 'active') return;
    if (!ready) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitAttempt({
        practiceSetItemId: item.id,
        exerciseId: view.id,
        answer,
        confidence: choice,
        startedAt: timing.startedAt,
        activeMs: timing.readActiveMs(),
      });
      setAttemptsHere(res.item.attempts);
      if (isWithheldAttempt(res)) {
        if (res.attempt.engineApplied) setSubmitted(res);
        else setError('이번 제출은 기록하지 않았어요. 다시 제출해 주세요.');
        onAnswered(res);
        return;
      }
      setResult(res);
      setConfidence(choice);
      if (proactive && choice === 'sure' && res.attempt.outcome !== 'correct') suggestHelp();
      onAnswered(res);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSubmitting(false);
    }
  };

  const retry = () => {
    setResult(null);
    setConfidence(null);
    headingRef.current?.focus();
  };

  const revealHint = async () => {
    if (assessment || hintsWaitForTry || hintPending || hints.length >= view.hintCount) return;
    setHintPending(true);
    try {
      const res = await openHint(view.id, item.id);
      setHints((h) => [...h, { level: res.level, text: res.text }]);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setHintPending(false);
    }
  };

  // An easier relearning item opens hint 1 by itself (learning-engine.md 재학습 규칙).
  const autoHint = useRef(
    item.reason === 'remedial_easier' && item.status === 'pending' && view.openedHints.length === 0,
  );
  useEffect(() => {
    if (!autoHint.current) return;
    autoHint.current = false;
    void revealHint();
  });

  const revealSolution = async () => {
    if (assessment) return;
    try {
      setSolution(await viewSolution(view.id, item.id));
    } catch (e) {
      setError(errorText(e));
    }
  };

  useExerciseShortcuts({
    ...(graded || alreadySubmitted ? {} : { onSubmit: () => void submit(ask ? 'sure' : null) }),
    ...(assessment ? {} : { onNextHint: () => void revealHint() }),
  });

  // An assessment does not name the concept of an item until the end (it would be a hint).
  const conceptShown = !assessment && (!hideConceptUntilGraded || result !== null);
  const goNext = () => {
    if (nextPending === null) onShowSummary();
    else onNavigate(nextPending);
  };
  const setDone = !setOpen;
  /** An open set with nothing pending: the last answer was wrong and the result not asked for. */
  const allDone =
    set.status === 'active' && !assessment && set.items.every((i) => i.status !== 'pending');

  const actions: ReactNode = result !== null && (
    <>
      {result.attempt.outcome !== 'correct' && setOpen && (
        <Button icon={<RotateCcw size={16} aria-hidden="true" />} onClick={retry}>
          다시 풀기
        </Button>
      )}
      {setDone ? (
        <Button variant="primary" onClick={onShowSummary}>
          결과 보기
        </Button>
      ) : (
        <Button
          variant={result.attempt.outcome === 'correct' ? 'primary' : 'secondary'}
          icon={<ArrowRight size={16} aria-hidden="true" />}
          onClick={goNext}
        >
          {nextPending === null ? '결과 보기' : '다음 문제'}
        </Button>
      )}
    </>
  );

  const problem = (
    <div className="practice-problem">
      {/* Announced without moving focus; the card itself is not a live region. */}
      <p className="sr-only" aria-live="polite">
        {remediation ? `잠깐 쉬어가요. ${remediationWhy(remediation)}` : ''}
      </p>
      {remediation && (
        <RemediationCard
          remediation={remediation}
          showTutorBadge={settings['tutor.proactiveSuggestions']}
          onGo={() => onFollowRemediation?.()}
          onDismiss={() => onDismissRemediation?.()}
        />
      )}
      <header className="practice-problem__meta">
        <h2 ref={headingRef} tabIndex={-1} className="practice-problem__title" id={promptId}>
          문제 {index + 1}
          <span className="sr-only"> / {set.items.length}</span>
        </h2>
        <span className="text-fg-secondary type-small">
          {TYPE_LABELS[exercise.typeId] ?? exercise.typeId}
        </span>
        <span className="text-fg-tertiary type-small" title={`난이도 L${view.difficulty}`}>
          L{view.difficulty}
        </span>
        {conceptShown && item.targetConcept && (
          <Badge variant="neutral">개념: {item.targetConcept.title}</Badge>
        )}
        {added && (
          <Badge variant="brand">
            {workedExample
              ? `단계적 풀이 예제 ${String(workedExample.stage)}/${String(workedExample.of)}`
              : added}
          </Badge>
        )}
      </header>
      <div className="practice-problem__prompt">
        <Markdown text={view.prompt} />
      </div>
      <ExerciseCode view={view} />
    </div>
  );

  const renderer = (
    <ExerciseRenderer
      exercise={exercise}
      value={answer}
      onChange={changeAnswer}
      disabled={graded || submitting}
      labelledBy={promptId}
      {...(drafts.statusText === undefined ? {} : { saveStatus: drafts.statusText })}
    />
  );

  const response = (
    <div className="practice-response">
      {!graded && allDone && (
        <div className="practice-closed" role="note">
          <p>모든 문제에 답했어요. 다시 풀어 보거나 결과를 볼 수 있어요.</p>
          <Button variant="secondary" onClick={onShowSummary}>
            결과 보기
          </Button>
        </div>
      )}
      {!graded && set.status !== 'active' && (
        <div className="practice-closed">
          <p>이 연습 세트는 이미 끝났어요.</p>
          <Button variant="primary" onClick={onShowSummary}>
            결과 보기
          </Button>
        </div>
      )}
      {submitted && (
        <div className="assessment-submitted" role="status">
          <p className="m-0">제출했어요. 정답과 해설은 평가가 끝나면 한꺼번에 보여 줘요.</p>
          {setOpen && nextPending !== null ? (
            <Button
              variant="primary"
              icon={<ArrowRight size={16} aria-hidden="true" />}
              onClick={goNext}
            >
              다음 문제
            </Button>
          ) : (
            <Button variant="primary" onClick={onShowSummary}>
              평가 결과 보기
            </Button>
          )}
        </div>
      )}
      {alreadySubmitted && (
        <p className="assessment-submitted m-0" role="note">
          <Lock size={14} aria-hidden="true" />
          이미 제출한 문항이에요. 답과 결과는 평가가 끝나면 볼 수 있어요.
        </p>
      )}
      {!graded && !alreadySubmitted && set.status === 'active' && (
        <ConfidencePicker
          onSubmit={(c) => void submit(c)}
          askConfidence={ask}
          disabledReason={ready ? null : notReadyReason(exercise)}
          submitting={submitting}
        />
      )}
      {error && (
        <p role="alert" className="practice-error">
          {error}
        </p>
      )}
      <FeedbackBanner
        result={result ? feedbackResultOf(result) : null}
        confidence={confidence}
        misconceptions={(result?.grade.misconceptions ?? []).map((m) => ({
          id: m.id,
          name: m.title,
        }))}
        {...(result ? { explanation: <Markdown text={result.grade.explanation} /> } : {})}
        actions={actions}
        checkLabels={GO_CHECK_LABELS}
      />
      {result && !result.attempt.correct && result.attempt.engineApplied && (
        <AiMistakeExplanation key={result.attempt.id} attemptId={result.attempt.id} />
      )}
      {result && <MasteryChangeList changes={result.masteryChanges} />}
      {result && <MisconceptionProgress changes={result.misconceptionChanges} />}
      {result && adaptationNote(result.adaptations) && (
        <p className="text-fg-secondary type-small">{adaptationNote(result.adaptations)}</p>
      )}
      {result && !result.attempt.engineApplied && (
        <p className="text-fg-secondary type-small">
          이번 제출은 기록에 반영하지 않았어요. 다시 제출해 주세요.
        </p>
      )}
      {view.hintCount > 0 && !alreadySubmitted && (
        <HintLadder
          locked={assessment || hintsWaitForTry}
          {...(hintsWaitForTry ? { lockedReason: '한 번 답을 제출해 본 뒤에 열려요' } : {})}
          hints={Array.from({ length: view.hintCount }, (_, i) => hints[i]?.text ?? '')}
          revealed={hints.length}
          onReveal={() => void revealHint()}
          onRevealAnswer={() => void revealSolution()}
          answerRevealed={solution !== null}
          answer={
            solution && (
              <>
                <SolutionContent solution={solution.solution} />
                <Markdown text={solution.explanation} />
              </>
            )
          }
          pending={hintPending}
          afterHints={
            !assessment && (
              <AiHint
                exerciseId={view.id}
                level={hints.length}
                request={() => ({
                  practiceSetItemId: item.id,
                  ...(work.current.answer !== null
                    ? { lastAnswer: JSON.stringify(work.current.answer).slice(0, 2_000) }
                    : {}),
                })}
              />
            )
          }
        />
      )}
      <footer className="practice-item-footer">
        <ReportButton exerciseId={view.id} />
        <div className="flex gap-2">
          {index > 0 && (
            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowLeft size={14} aria-hidden="true" />}
              onClick={() => {
                onNavigate(index - 1);
              }}
            >
              이전 문제
            </Button>
          )}
          {!graded &&
            item.status === 'pending' &&
            setOpen &&
            (onSkip !== undefined || nextPending !== null) && (
              <Button
                variant="ghost"
                size="sm"
                loading={skipping}
                icon={<SkipForward size={14} aria-hidden="true" />}
                onClick={() => {
                  if (!onSkip) {
                    if (nextPending !== null) onNavigate(nextPending);
                    return;
                  }
                  setSkipping(true);
                  void onSkip().finally(() => {
                    setSkipping(false);
                  });
                }}
              >
                건너뛰기
              </Button>
            )}
          {!graded && item.status !== 'pending' && index < set.items.length - 1 && (
            <Button
              variant="ghost"
              size="sm"
              icon={<ArrowRight size={14} aria-hidden="true" />}
              onClick={() => {
                onNavigate(index + 1);
              }}
            >
              다음 문제
            </Button>
          )}
        </div>
      </footer>
    </div>
  );

  if (alreadySubmitted) {
    return (
      <div className="practice-layout practice-layout--single" data-exercise-id={view.id}>
        {problem}
        {response}
      </div>
    );
  }

  return (
    <div
      {...{ [SELECTABLE_ATTR]: '' }}
      className="practice-layout practice-layout--single"
      data-type={exercise.typeId}
      data-exercise-id={view.id}
    >
      {problem}
      {renderer}
      {response}
    </div>
  );
}
