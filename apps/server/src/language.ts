import { registry, type GoRun, type GoRunPlan } from '@proginone/exercise-kit';
import type { CodeRunner, LanguageKit } from '@proginone/server-kit/language';
import { goAnswerView, goSolutionView } from './solution-view.ts';

/** Exercise types whose answer is Go source in the editor (`{ code }`); they keep a draft. */
const CODE_EXERCISE_TYPES = ['implement_function', 'fix_bug'] as const;

/**
 * Go for the shared learning layer (third extraction 2b): the Go exercise registry, and code run
 * by the server with the learner's Go when grading (G-003). Run results are not stored. Without a
 * `runner`, exercises that need a run answer 409 `EXERCISE_NOT_RUNNABLE` (`go-unavailable`).
 * "정답 보기" and "내 답" of the Go types come from solution-view.ts.
 */
export function goLanguage(runner?: CodeRunner<GoRunPlan, GoRun>): LanguageKit<GoRun, GoRunPlan> {
  return {
    registry,
    runSource: {
      kind: 'server',
      ...(runner ? { runner } : {}),
      unavailableMessage: 'Go 코드를 실행할 수 없어요.',
      unavailableReason: 'go-unavailable',
      clientRunMessage: 'Go 코드는 서버가 실행해요. 실행 결과를 보내지 마세요.',
    },
    solutionView: goSolutionView,
    answerView: goAnswerView,
    // Mock exam runtime generation (D-104): find_bug_line grades without a run, but its generated
    // code must show the symptom and fixedCode must remove it, so those candidates go through the
    // execution verification handshake. Every other type keeps its own requiresRun.
    generatedVerificationNeedsRun: (typeId, spec) =>
      typeId === 'find_bug_line'
        ? true
        : (registry.getExerciseType(typeId)?.requiresRun(spec) ?? false),
    drafts: {
      exerciseTypes: CODE_EXERCISE_TYPES,
      isEditableExample: (props) => props['lang'] === 'go' && props['editable'] !== false,
    },
  };
}
