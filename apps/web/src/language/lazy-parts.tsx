import { Skeleton } from '@proginone/ui';
import type { KitRendererProps, LessonComponentProps } from '@proginone/web-kit/language';
import { lazy, Suspense } from 'react';

// The heavy parts of the language kit (the Go renderers, the lesson examples with their editor
// and run output) load with the first exercise or example, not with the first screen.

const ExerciseRenderer = lazy(() =>
  import('../features/practice/exercise.tsx').then((m) => ({ default: m.KitExerciseRenderer })),
);
const RunnableExample = lazy(() =>
  import('../features/lesson-reader/RunnableExampleBlock.tsx').then((m) => ({
    default: m.GoRunnableExample,
  })),
);

/** `exercises.Renderer`. */
export function GoExerciseRenderer(props: KitRendererProps) {
  return (
    <Suspense fallback={<Skeleton variant="block" height={160} />}>
      <ExerciseRenderer {...props} />
    </Suspense>
  );
}

/** `lessonComponents.RunnableExample`. */
export function GoLessonExample(props: LessonComponentProps) {
  return (
    <Suspense fallback={<Skeleton variant="block" height={200} />}>
      <RunnableExample {...props} />
    </Suspense>
  );
}
