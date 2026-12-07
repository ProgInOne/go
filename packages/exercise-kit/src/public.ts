// The public specs the browser validates (apps/web `exercise-model.ts`), apart from the registry:
// `index.ts` builds the registry with the grading code at load, which the web app does not need
// in its first load.
export {
  fillBlankPublicSpecSchema,
  type FillBlankAnswer,
  type FillBlankPublicSpec,
} from './types/fill-blank.ts';
export { findBugLinePublicSpecSchema, type FindBugLinePublicSpec } from './types/find-bug-line.ts';
export { fixBugPublicSpecSchema, type FixBugPublicSpec } from './types/fix-bug.ts';
export {
  implementFunctionPublicSpecSchema,
  type ImplementFunctionAnswer,
  type ImplementFunctionPublicSpec,
} from './types/implement-function.ts';
export {
  parsonsPublicSpecSchema,
  type ParsonsAnswer,
  type ParsonsPublicSpec,
} from './types/parsons.ts';
export {
  predictOutputPublicSpecSchema,
  type PredictOutputPublicSpec,
} from './types/predict-output.ts';
