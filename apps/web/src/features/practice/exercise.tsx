// The exercise renderer of this repository's exercise types: the common choice types
// (@proginone/exercise-ui's choice model) and the Go types (G-002).
import type {
  FillBlankAnswer,
  ImplementFunctionAnswer,
  ParsonsAnswer,
} from '@proginone/exercise-kit';
import { ChoiceRenderer, type ChoiceAnswerByType, type ChoiceTypeId } from '@proginone/exercise-ui';
import type { KitRendererProps } from '@proginone/web-kit/language';
import { FillBlank } from './FillBlank.tsx';
import { FindBugLine, type FindBugLineDraft } from './FindBugLine.tsx';
import { Parsons } from './Parsons.tsx';
import { ImplementFunction } from './ImplementFunction.tsx';
import { PredictOutput, type PredictOutputDraft } from './PredictOutput.tsx';
import type { AnswerByType, RenderableExercise, RenderableTypeId } from './exercise-model.ts';

export * from './exercise-model.ts';

export interface ExerciseRendererProps {
  exercise: RenderableExercise;
  /** Answer for `exercise.typeId` (start from `initialAnswer(exercise)`). */
  value: AnswerByType[RenderableTypeId];
  onChange: (answer: NonNullable<AnswerByType[RenderableTypeId]>) => void;
  disabled?: boolean;
  labelledBy?: string;
  /** mcq_single: correct option revealed after grading. */
  correctOptionId?: string | null;
  /** Code types: how the draft is saved ("저장됨"). */
  saveStatus?: string;
}

/** Picks the renderer for `exercise.typeId`. */
export function ExerciseRenderer({
  exercise,
  value,
  onChange,
  saveStatus,
  ...rest
}: ExerciseRendererProps) {
  const status = saveStatus === undefined ? {} : { saveStatus };
  if (exercise.typeId === 'predict_output') {
    const { correctOptionId: _ignored, ...common } = rest;
    return (
      <PredictOutput
        spec={exercise.spec}
        value={value as PredictOutputDraft}
        onChange={onChange}
        {...common}
      />
    );
  }
  if (exercise.typeId === 'implement_function') {
    const { correctOptionId: _ignored, ...common } = rest;
    return (
      <ImplementFunction
        spec={exercise.spec}
        value={value as ImplementFunctionAnswer}
        onChange={onChange}
        {...status}
        {...common}
      />
    );
  }
  if (exercise.typeId === 'fill_blank') {
    const { correctOptionId: _ignored, ...common } = rest;
    return (
      <FillBlank
        spec={exercise.spec}
        value={value as FillBlankAnswer}
        onChange={onChange}
        {...common}
      />
    );
  }
  if (exercise.typeId === 'parsons') {
    const { correctOptionId: _ignored, ...common } = rest;
    return (
      <Parsons
        spec={exercise.spec}
        value={value as ParsonsAnswer}
        onChange={onChange}
        {...common}
      />
    );
  }
  if (exercise.typeId === 'find_bug_line') {
    const { correctOptionId: _ignored, ...common } = rest;
    return (
      <FindBugLine
        spec={exercise.spec}
        value={value as FindBugLineDraft}
        onChange={onChange}
        {...common}
      />
    );
  }
  if (exercise.typeId === 'fix_bug') {
    const { correctOptionId: _ignored, ...common } = rest;
    const { buggy, ...others } = exercise.spec;
    return (
      <ImplementFunction
        spec={{ ...others, starter: buggy }}
        value={value as ImplementFunctionAnswer}
        onChange={onChange}
        {...status}
        {...common}
      />
    );
  }
  return (
    <ChoiceRenderer
      exercise={exercise}
      value={value as ChoiceAnswerByType[ChoiceTypeId]}
      onChange={onChange}
      {...rest}
    />
  );
}

/**
 * The renderer as the shared screens call it (`WebLanguageKit.exercises.Renderer`): only the props
 * these renderers know. The editor reads 자동 완성 itself; checks show in the shared feedback.
 */
export function KitExerciseRenderer({
  exercise,
  value,
  onChange,
  disabled,
  labelledBy,
  saveStatus,
  correctOptionId,
}: KitRendererProps) {
  return (
    <ExerciseRenderer
      exercise={exercise as RenderableExercise}
      value={value as AnswerByType[RenderableTypeId]}
      onChange={onChange}
      {...(disabled === undefined ? {} : { disabled })}
      {...(labelledBy === undefined ? {} : { labelledBy })}
      {...(typeof saveStatus === 'string' ? { saveStatus } : {})}
      {...(typeof correctOptionId === 'string' || correctOptionId === null
        ? { correctOptionId }
        : {})}
    />
  );
}
