import type { FindBugLineAnswer, FindBugLinePublicSpec } from '@proginone/exercise-kit';
import { InlineText } from '@proginone/exercise-ui';
import { Bug } from 'lucide-react';
import { useId } from 'react';

/** Answer while being edited: the line and the cause can be picked in any order. */
export type FindBugLineDraft = Partial<FindBugLineAnswer>;

export interface FindBugLineProps {
  spec: FindBugLinePublicSpec;
  value: FindBugLineDraft;
  onChange: (answer: FindBugLineDraft) => void;
  disabled?: boolean;
  labelledBy?: string;
}

const pickable =
  'flex cursor-pointer items-start gap-2 rounded-sm px-2 has-checked:bg-selected has-checked:outline has-checked:outline-(--color-border-strong) has-focus-visible:outline-2 has-focus-visible:outline-(--color-focus-ring) has-disabled:cursor-default';

/**
 * `find_bug_line` (G-006): the symptom, then the read-only program where every line is an option
 * of one radio group (arrow keys move between lines), then the cause options when there are any.
 * The program is never run here: a panic trace would name the line.
 */
export function FindBugLine({ spec, value, onChange, disabled, labelledBy }: FindBugLineProps) {
  const name = useId();
  const linesLabelId = useId();
  const causeLabelId = useId();
  const update = (patch: FindBugLineDraft) => {
    if (!disabled) onChange({ ...value, ...patch });
  };
  return (
    <div
      className="grid gap-3"
      role="group"
      {...(labelledBy === undefined
        ? { 'aria-label': '버그 줄 찾기' }
        : { 'aria-labelledby': labelledBy })}
    >
      <div className="flex items-start gap-2 rounded-md border border-line bg-subtle p-3">
        <Bug size={16} aria-hidden="true" className="mt-1 shrink-0 text-fg-secondary" />
        <div>
          <p className="m-0 font-semibold type-small">증상</p>
          <p className="m-0">
            <InlineText text={spec.symptom} />
          </p>
        </div>
      </div>
      <p id={linesLabelId} className="m-0 font-medium">
        증상의 원인이 되는 줄을 고르세요.
      </p>
      <div
        role="radiogroup"
        aria-labelledby={linesLabelId}
        className="overflow-x-auto rounded-md border border-line bg-surface py-2 font-mono text-[14px] leading-7"
      >
        {spec.code.split('\n').map((code, index) => {
          const line = index + 1;
          return (
            <label key={line} className={pickable}>
              <input
                type="radio"
                className="sr-only"
                name={`${name}-line`}
                value={line}
                checked={value.line === line}
                disabled={disabled}
                aria-label={`${String(line)}번 줄: ${code.trim() === '' ? '빈 줄' : code.trim()}`}
                onChange={() => {
                  update({ line });
                }}
              />
              <span
                className="w-8 shrink-0 text-right text-fg-secondary select-none"
                aria-hidden="true"
              >
                {line}
              </span>
              <code className="whitespace-pre" aria-hidden="true">
                {code === '' ? ' ' : code.replaceAll('\t', '    ')}
              </code>
            </label>
          );
        })}
      </div>
      {spec.causeOptions && (
        <div className="grid gap-2">
          <p id={causeLabelId} className="m-0 font-medium">
            그 줄이 문제인 이유를 고르세요.
          </p>
          <div role="radiogroup" aria-labelledby={causeLabelId} className="grid gap-2">
            {spec.causeOptions.map((cause) => (
              <label key={cause.id} className={`${pickable} border border-line py-2`}>
                <input
                  type="radio"
                  className="mt-1"
                  name={`${name}-cause`}
                  value={cause.id}
                  checked={value.causeId === cause.id}
                  disabled={disabled}
                  onChange={() => {
                    update({ causeId: cause.id });
                  }}
                />
                <span>
                  <InlineText text={cause.text} />
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
