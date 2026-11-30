// The exercise model and renderer of this repository's exercise types: the common choice types
// (@proginone/exercise-ui's choice model) and the Go types (G-002).
import {
  fillBlankPublicSpecSchema,
  findBugLinePublicSpecSchema,
  fixBugPublicSpecSchema,
  parsonsPublicSpecSchema,
  type ParsonsAnswer,
  type ParsonsPublicSpec,
  type FillBlankAnswer,
  type FillBlankPublicSpec,
  type FindBugLinePublicSpec,
  implementFunctionPublicSpecSchema,
  type FixBugPublicSpec,
  predictOutputPublicSpecSchema,
  type ImplementFunctionAnswer,
  type ImplementFunctionPublicSpec,
  type PredictOutputPublicSpec,
} from '@proginone/exercise-kit';
import {
  ChoiceRenderer,
  choiceInitialAnswer,
  choiceNotReadyReason,
  isChoiceAnswerReady,
  isChoiceType,
  parseChoicePublicSpec,
  type ChoiceAnswerByType,
  type ChoiceExercise,
  type ChoiceTypeId,
} from '@proginone/exercise-ui';
import { FillBlank } from './FillBlank.tsx';
import { FindBugLine, type FindBugLineDraft } from './FindBugLine.tsx';
import { Parsons } from './Parsons.tsx';
import { ImplementFunction } from './ImplementFunction.tsx';
import { PredictOutput, type PredictOutputDraft } from './PredictOutput.tsx';

export type RenderableTypeId =
  | ChoiceTypeId
  | 'predict_output'
  | 'implement_function'
  | 'fix_bug'
  | 'fill_blank'
  | 'find_bug_line'
  | 'parsons';
export interface PredictExercise {
  typeId: 'predict_output';
  spec: PredictOutputPublicSpec;
}
export interface ImplementExercise {
  typeId: 'implement_function';
  spec: ImplementFunctionPublicSpec;
}
export interface FixBugExercise {
  typeId: 'fix_bug';
  spec: FixBugPublicSpec;
}
export interface FillBlankExercise {
  typeId: 'fill_blank';
  spec: FillBlankPublicSpec;
}
export interface FindBugLineExercise {
  typeId: 'find_bug_line';
  spec: FindBugLinePublicSpec;
}
export interface ParsonsExercise {
  typeId: 'parsons';
  spec: ParsonsPublicSpec;
}
export type RenderableExercise =
  | ChoiceExercise
  | PredictExercise
  | ImplementExercise
  | FixBugExercise
  | FillBlankExercise
  | FindBugLineExercise
  | ParsonsExercise;
export interface AnswerByType extends ChoiceAnswerByType {
  predict_output: PredictOutputDraft;
  implement_function: ImplementFunctionAnswer;
  fix_bug: ImplementFunctionAnswer;
  fill_blank: FillBlankAnswer;
  find_bug_line: FindBugLineDraft;
  parsons: ParsonsAnswer;
}

/** Validates a public spec from the server; null for a type this app cannot render. */
export function parsePublicSpec(typeId: string, raw: unknown): RenderableExercise | null {
  if (isChoiceType(typeId)) return parseChoicePublicSpec(typeId, raw);
  if (typeId === 'predict_output') {
    const parsed = predictOutputPublicSpecSchema.safeParse(raw);
    return parsed.success ? { typeId, spec: parsed.data } : null;
  }
  if (typeId === 'implement_function') {
    const parsed = implementFunctionPublicSpecSchema.safeParse(raw);
    return parsed.success ? { typeId, spec: parsed.data } : null;
  }
  if (typeId === 'fix_bug') {
    const parsed = fixBugPublicSpecSchema.safeParse(raw);
    return parsed.success ? { typeId, spec: parsed.data } : null;
  }
  if (typeId === 'fill_blank') {
    const parsed = fillBlankPublicSpecSchema.safeParse(raw);
    return parsed.success ? { typeId, spec: parsed.data } : null;
  }
  if (typeId === 'find_bug_line') {
    const parsed = findBugLinePublicSpecSchema.safeParse(raw);
    return parsed.success ? { typeId, spec: parsed.data } : null;
  }
  if (typeId === 'parsons') {
    const parsed = parsonsPublicSpecSchema.safeParse(raw);
    return parsed.success ? { typeId, spec: parsed.data } : null;
  }
  return null;
}

/** The empty answer an exercise starts from. */
export function initialAnswer(exercise: RenderableExercise): AnswerByType[RenderableTypeId] {
  if (exercise.typeId === 'predict_output') {
    return exercise.spec.answerKind === 'output' ? { output: '' } : null;
  }
  if (exercise.typeId === 'implement_function') return { code: exercise.spec.starter };
  if (exercise.typeId === 'fix_bug') return { code: exercise.spec.buggy };
  if (exercise.typeId === 'fill_blank') return { blanks: {} };
  if (exercise.typeId === 'find_bug_line') return {};
  if (exercise.typeId === 'parsons') return { order: [] };
  return choiceInitialAnswer(exercise);
}

/** Whether the answer can be submitted. */
export function isAnswerReady(
  exercise: RenderableExercise,
  answer: AnswerByType[RenderableTypeId],
): boolean {
  if (exercise.typeId === 'predict_output') {
    if (answer === null || typeof answer !== 'object') return false;
    if ('output' in answer) return typeof answer.output === 'string' && answer.output.trim() !== '';
    return 'choiceId' in answer;
  }
  if (exercise.typeId === 'fill_blank') {
    const blanks = (answer as FillBlankAnswer | null)?.blanks ?? {};
    return exercise.spec.blanks.every((b) => (blanks[b.id] ?? '').trim() !== '');
  }
  if (exercise.typeId === 'parsons')
    return ((answer as ParsonsAnswer | null)?.order.length ?? 0) > 0;
  if (exercise.typeId === 'find_bug_line') {
    const draft = (answer ?? {}) as FindBugLineDraft;
    return draft.line !== undefined && (!exercise.spec.causeOptions || draft.causeId !== undefined);
  }
  if (exercise.typeId === 'implement_function' || exercise.typeId === 'fix_bug') {
    return (
      typeof answer === 'object' && answer !== null && 'code' in answer && answer.code.trim() !== ''
    );
  }
  return isChoiceAnswerReady(exercise, answer as ChoiceAnswerByType[ChoiceTypeId]);
}

/** Why the answer cannot be submitted yet. */
export function notReadyReason(exercise: RenderableExercise): string {
  if (exercise.typeId === 'predict_output') {
    return exercise.spec.answerKind === 'output'
      ? '예상한 출력을 적어 주세요'
      : '보기를 골라 주세요';
  }
  if (exercise.typeId === 'implement_function') return '코드를 작성해 주세요';
  if (exercise.typeId === 'fix_bug') return '코드를 고쳐 주세요';
  if (exercise.typeId === 'fill_blank') return '빈칸을 모두 채워 주세요';
  if (exercise.typeId === 'parsons') return '코드 조각을 답안에 놓아 주세요';
  if (exercise.typeId === 'find_bug_line') {
    return exercise.spec.causeOptions ? '줄과 원인을 골라 주세요' : '줄을 골라 주세요';
  }
  return choiceNotReadyReason(exercise);
}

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
