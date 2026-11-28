import type { FillBlankAnswer, FillBlankPublicSpec } from '@proginone/exercise-kit';
import { Fragment } from 'react';

export interface FillBlankProps {
  spec: FillBlankPublicSpec;
  value: FillBlankAnswer;
  onChange: (answer: FillBlankAnswer) => void;
  disabled?: boolean;
  labelledBy?: string;
}

const PLACEHOLDER = /\{\{blank:([a-z0-9][a-z0-9_-]{0,47})\}\}/g;

/** The template split into code text and blank IDs, in order. */
export function templateParts(template: string): ({ text: string } | { blank: string })[] {
  const parts: ({ text: string } | { blank: string })[] = [];
  let last = 0;
  for (const m of template.matchAll(PLACEHOLDER)) {
    if (m.index > last) parts.push({ text: template.slice(last, m.index) });
    parts.push({ blank: m[1] ?? '' });
    last = m.index + m[0].length;
  }
  if (last < template.length) parts.push({ text: template.slice(last) });
  return parts;
}

/**
 * `fill_blank` (G-005): the Go code with an input in each `{{blank:id}}`, in the workbench. In
 * code mode the filled-in program is run against the listed cases when submitted.
 */
export function FillBlank({ spec, value, onChange, disabled, labelledBy }: FillBlankProps) {
  const order = spec.blanks.map((b) => b.id);
  const widths = new Map(spec.blanks.map((b) => [b.id, b.width]));
  return (
    <div className="grid gap-3">
      <section className="workbench" aria-label="빈칸 채우기">
        <pre
          className="m-0 overflow-x-auto rounded-md border border-line bg-surface p-3 font-mono text-[14px] leading-8"
          {...(labelledBy === undefined ? {} : { 'aria-describedby': labelledBy })}
        >
          <code>
            {templateParts(spec.template).map((part, i) =>
              'text' in part ? (
                <Fragment key={i}>{part.text}</Fragment>
              ) : (
                <input
                  key={i}
                  type="text"
                  aria-label={`빈칸 ${String(order.indexOf(part.blank) + 1)}`}
                  value={value.blanks[part.blank] ?? ''}
                  disabled={disabled}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  size={Math.max(2, widths.get(part.blank) ?? 6)}
                  onChange={(e) => {
                    onChange({ blanks: { ...value.blanks, [part.blank]: e.target.value } });
                  }}
                  className="mx-0.5 rounded-sm border border-(--color-border-input) bg-subtle px-1 font-mono text-fg"
                />
              ),
            )}
          </code>
        </pre>
      </section>
      {spec.mode === 'code' && spec.checks && (
        <div>
          <p className="mb-1 font-semibold text-fg-secondary type-small">확인하는 사례</p>
          <ul className="m-0 grid gap-1 pl-5 type-small">
            {spec.checks.map((c) => (
              <li key={c.id}>{c.description}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
