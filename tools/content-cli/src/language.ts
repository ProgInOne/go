import { conceptSchema, courseSchema } from '@proginone/content-schema';
import type { ContentLanguageKit, MdxLanguageKit } from '@proginone/content-kit';
import { checkSpec, leakFingerprints, redactSpec } from '@proginone/exercise-kit';
import type { GoRunner } from '@proginone/go-runner';
import { z } from 'zod';
import { GO_QUANTITY } from './quantity.ts';
import { createGoRunCheck } from './run-check.ts';

/**
 * This repository's language kit on top of the common content schemas (JS D-092). The common
 * schemas leave language-specific values open; here they are narrowed or added. Always extend the
 * common schema; never redefine it.
 */

/** Course languages this repository serves. */
export const COURSE_LANGUAGES = ['go'] as const;
export type CourseLanguage = (typeof COURSE_LANGUAGES)[number];

/** courses/<course>/course.yaml */
export const goCourseSchema = courseSchema.extend({ language: z.enum(COURSE_LANGUAGES) });
export type GoCourseSource = z.infer<typeof goCourseSchema>;

/** Hosts a concept's reference document may live on: the Go site and the package docs. */
const DOC_URL = /^https:\/\/(go\.dev|pkg\.go\.dev)\/[\w./#%-]*$/;

/** One entry of content/concepts/<file>.yaml, with the official reference document. */
export const goConceptSchema = conceptSchema.extend({
  /** Full URL on go.dev or pkg.go.dev, e.g. `https://go.dev/ref/spec#Short_variable_declarations`. */
  doc: z.string().regex(DOC_URL, 'go.dev 또는 pkg.go.dev의 https 주소여야 합니다').optional(),
});
export type GoConceptSource = z.infer<typeof goConceptSchema>;
export const goConceptsFileSchema = z.array(goConceptSchema);

/** The reference document URL stored in content.db `concepts.doc_url`. */
export const docUrlOf = (concept: GoConceptSource): string | null => concept.doc ?? null;

/**
 * Types a `usage: check` item may use: the short types the lesson body answers in place, graded
 * without running code (JS D-091). "직접 써 보기" (`usage: try`) comes later; until then it is
 * rejected like any type the kit does not allow.
 */
export const CHECK_EXERCISE_TYPES = ['mcq_single', 'mcq_multi', 'true_false'] as const;

/** Message for content that needs Go execution in a place the tool does not support yet (G-001). */
const NEEDS_RUN = 'Go 코드 실행은 아직 없습니다(G-001). 실행 방식은 Go 전용 설계에서 정합니다';

const EXAMPLE_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The Go components added to the common MDX set (Go G-002). */
export const GO_MDX: MdxLanguageKit = {
  components: {
    /**
     * A Go program the learner runs on the local server (G-002). `predict` asks for a guess first,
     * `editable` lets the learner change it, `expectError` marks code meant to fail to compile.
     */
    RunnableExample: {
      codeChild: true,
      props: {
        id: { type: 'string', required: true },
        lang: { type: ['go'], required: true },
        predict: { type: 'boolean' },
        editable: { type: 'boolean' },
        expectError: { type: 'boolean' },
      },
    },
  },
  refs: {
    RunnableExample: ({ props }) => {
      if (typeof props['id'] !== 'string') return {};
      if (!EXAMPLE_ID.test(props['id'])) {
        return {
          errors: [`<RunnableExample id>: 소문자, 숫자, 하이픈만 쓸 수 있습니다: ${props['id']}`],
        };
      }
      return { refs: { examples: [props['id']] } };
    },
  },
};

const EXERCISES: ContentLanguageKit['exercises'] = {
  validateSpec: (type, spec) => checkSpec(type, spec),
  redact: (type, spec) => redactSpec(type, spec) as Record<string, unknown>,
  leakFingerprints: (type, spec) => leakFingerprints(type, spec),
};

/** The parts of the kit that do not need a runner (check and build). */
export const GO_LANGUAGE: ContentLanguageKit = {
  courseSchema: goCourseSchema,
  conceptsSchema: goConceptsFileSchema,
  docUrlOf,
  exercises: EXERCISES,
  usageTypes: { check: CHECK_EXERCISE_TYPES, try: [] },
  usageAllows: (usage, exercise) =>
    usage === 'check' && (CHECK_EXERCISE_TYPES as readonly string[]).includes(exercise.type),
  expectationInput: (spec) => ({
    v: 1,
    code: spec['code'] ?? null,
    stdin: spec['stdin'] ?? null,
    answerKind: spec['answerKind'] ?? null,
    choices: spec['choices'] ?? null,
  }),
  mdx: GO_MDX,
  quantity: GO_QUANTITY,
  rules: {
    lesson: (context, lesson) => {
      for (const template of lesson.templates) {
        context.diagnostics.error(
          template.file,
          '문제 템플릿은 아직 지원하지 않습니다(G-001). Go 전용 설계에서 정합니다',
        );
      }
      const { file, data } = lesson.meta;
      if (data.kind === 'project') {
        context.diagnostics.error(file, `프로젝트 단원은 아직 쓸 수 없습니다. ${NEEDS_RUN}`);
      }
      for (const { file: exFile, data: ex } of lesson.exercises) {
        if (ex.usage === 'project') {
          context.diagnostics.error(exFile, `usage: project 문제는 쓸 수 없습니다. ${NEEDS_RUN}`);
        }
      }
    },
  },
};

/** The kit with execution verification for `check --run`. */
export function createGoLanguage(
  runner: Pick<GoRunner, 'run' | 'format' | 'analyze'>,
): ContentLanguageKit {
  return { ...GO_LANGUAGE, run: createGoRunCheck(runner) };
}
