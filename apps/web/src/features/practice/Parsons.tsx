import { indentGoLines, type ParsonsAnswer, type ParsonsPublicSpec } from '@proginone/exercise-kit';
import { Button } from '@proginone/ui';
import { ArrowDown, ArrowUp, Plus, Undo2 } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

export interface ParsonsProps {
  spec: ParsonsPublicSpec;
  value: ParsonsAnswer;
  onChange: (answer: ParsonsAnswer) => void;
  disabled?: boolean;
  labelledBy?: string;
}

const DRAG_TYPE = 'application/x-proginone-block';

/**
 * `parsons` (G-006, the JavaScript renderer without indent controls): two columns, "코드 조각"
 * (unused blocks) and "내 답안" (the program being built), indented by brace depth.
 *
 * Keyboard first (WCAG 2.5.7: dragging is only an enhancement):
 * - a block button adds that block to the end of the answer (`Enter`/`Space`);
 * - the answer is one tab stop (a listbox): `↑`/`↓` select a line, `Alt+↑`/`Alt+↓` move it,
 *   `Delete`/`Backspace` return it to the blocks;
 * - the toolbar buttons under the answer do the same for the selected line.
 * Every change is announced in a polite live region.
 */
export function Parsons({ spec, value, onChange, disabled = false, labelledBy }: ParsonsProps) {
  const baseId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const bankRef = useRef<HTMLElement>(null);
  /** Where focus goes after a change removes the focused control from the page. */
  const focusAfter = useRef<{ bank: number } | 'list' | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const blocks = new Map(spec.blocks.map((b) => [b.id, b]));
  const order = value.order.filter((id) => blocks.has(id));
  const used = new Set(order);
  const bank = spec.blocks.filter((b) => !used.has(b.id));
  const selectedIndex = selected === null ? -1 : order.indexOf(selected);
  const current = selectedIndex >= 0 ? selectedIndex : order.length > 0 ? 0 : -1;
  const codeOf = (id: string) => blocks.get(id)?.code ?? '';
  const shown = indentGoLines(order.map(codeOf));

  useEffect(() => {
    const target = focusAfter.current;
    if (target === null) return;
    focusAfter.current = null;
    const buttons = bankRef.current?.querySelectorAll<HTMLButtonElement>('button') ?? [];
    const button =
      target === 'list' ? undefined : buttons[Math.min(target.bank, buttons.length - 1)];
    if (button) button.focus();
    else listRef.current?.focus();
  });

  const commit = (next: string[], message: string, focusId: string | null = selected) => {
    if (disabled) return;
    onChange({ order: next });
    setAnnouncement(message);
    setSelected(focusId);
  };

  const add = (id: string, at = order.length) => {
    const next = [...order];
    next.splice(at, 0, id);
    commit(next, `"${codeOf(id)}"을(를) 답안 ${String(at + 1)}번째 줄에 놓았어요.`, id);
  };

  const remove = (index: number) => {
    const id = order[index];
    if (id === undefined) return;
    const next = order.filter((_, i) => i !== index);
    commit(
      next,
      `"${codeOf(id)}"을(를) 코드 조각으로 돌려놓았어요.`,
      next[Math.min(index, next.length - 1)] ?? null,
    );
    // Keep focus in the answer; when it is empty, go to the returned block.
    focusAfter.current = next.length > 0 ? 'list' : { bank: spec.blocks.length };
  };

  const moveTo = (from: number, to: number) => {
    const id = order[from];
    if (id === undefined || to < 0 || to >= order.length || to === from) return;
    const next = [...order];
    next.splice(from, 1);
    next.splice(to, 0, id);
    commit(next, `${String(to + 1)}번째 줄로 옮겼어요.`, id);
  };

  const onListKey = (event: KeyboardEvent<HTMLUListElement>) => {
    if (disabled || current < 0) return;
    const { key, altKey } = event;
    let handled = true;
    if (key === 'ArrowUp' && altKey) moveTo(current, current - 1);
    else if (key === 'ArrowDown' && altKey) moveTo(current, current + 1);
    else if (key === 'ArrowUp') setSelected(order[Math.max(0, current - 1)] ?? null);
    else if (key === 'ArrowDown')
      setSelected(order[Math.min(order.length - 1, current + 1)] ?? null);
    else if (key === 'Home') setSelected(order[0] ?? null);
    else if (key === 'End') setSelected(order[order.length - 1] ?? null);
    else if (key === 'Delete' || key === 'Backspace') remove(current);
    else handled = false;
    if (handled) event.preventDefault();
  };

  // ── Drag and drop (pointer enhancement) ──
  const dragStart = (event: DragEvent, id: string) => {
    event.dataTransfer.setData(DRAG_TYPE, id);
    event.dataTransfer.effectAllowed = 'move';
  };
  const allowDrop = (event: DragEvent) => {
    if (!disabled && event.dataTransfer.types.includes(DRAG_TYPE)) event.preventDefault();
  };
  const dropInAnswer = (event: DragEvent, at: number) => {
    const id = event.dataTransfer.getData(DRAG_TYPE);
    if (!id || !blocks.has(id) || disabled) return;
    event.preventDefault();
    event.stopPropagation();
    const from = order.indexOf(id);
    if (from < 0) add(id, at);
    else moveTo(from, from < at ? at - 1 : at);
  };
  const dropInBank = (event: DragEvent) => {
    const index = order.indexOf(event.dataTransfer.getData(DRAG_TYPE));
    if (index < 0 || disabled) return;
    event.preventDefault();
    remove(index);
  };

  const bankId = `${baseId}-bank`;
  const answerLabelId = `${baseId}-answer`;
  const keysId = `${baseId}-keys`;
  const currentId = current >= 0 ? order[current] : undefined;
  const column = 'grid content-start gap-2 rounded-md border border-line bg-surface p-3';

  return (
    <div
      className="grid gap-3"
      role="group"
      {...(labelledBy === undefined
        ? { 'aria-label': '코드 줄 순서 맞추기' }
        : { 'aria-labelledby': labelledBy })}
    >
      <p className="m-0 text-fg-secondary type-small">
        필요 없는 조각이 섞여 있을 수 있어요. 들여쓰기는 중괄호에 맞춰 자동으로 들어가요.
      </p>
      <div className="grid gap-3 md:grid-cols-2">
        <section
          ref={bankRef}
          className={column}
          aria-labelledby={bankId}
          onDragOver={allowDrop}
          onDrop={dropInBank}
        >
          <h3 id={bankId} className="m-0 font-semibold type-small">
            코드 조각
          </h3>
          {bank.length === 0 ? (
            <p className="m-0 text-fg-secondary type-small">모든 조각을 답안에 놓았어요.</p>
          ) : (
            <ul className="m-0 grid list-none gap-1 p-0">
              {bank.map((block, bankIndex) => (
                <li key={block.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 rounded-sm border border-line bg-subtle px-2 py-1 text-left font-mono text-[14px] hover:bg-hover disabled:cursor-default"
                    draggable={!disabled}
                    disabled={disabled}
                    aria-describedby={`${baseId}-add-hint`}
                    onDragStart={(event) => {
                      dragStart(event, block.id);
                    }}
                    onClick={() => {
                      add(block.id);
                      focusAfter.current = { bank: bankIndex };
                    }}
                  >
                    <Plus size={14} aria-hidden="true" className="shrink-0 text-fg-secondary" />
                    <code className="whitespace-pre">{block.code}</code>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p id={`${baseId}-add-hint`} className="sr-only">
            누르면 답안 끝에 놓아요.
          </p>
        </section>
        <section className={column} aria-labelledby={answerLabelId}>
          <h3 id={answerLabelId} className="m-0 font-semibold type-small">
            내 답안
          </h3>
          <ul
            ref={listRef}
            role="listbox"
            aria-labelledby={answerLabelId}
            aria-describedby={keysId}
            aria-activedescendant={currentId ? `${baseId}-line-${currentId}` : undefined}
            aria-disabled={disabled || undefined}
            tabIndex={order.length > 0 ? 0 : -1}
            className="m-0 grid min-h-16 list-none content-start gap-0.5 rounded-sm p-0 font-mono text-[14px] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)"
            onKeyDown={onListKey}
            onDragOver={allowDrop}
            onDrop={(event) => {
              dropInAnswer(event, order.length);
            }}
          >
            {order.map((id, index) => {
              const isCurrent = index === current && !disabled;
              return (
                <li
                  key={id}
                  id={`${baseId}-line-${id}`}
                  role="option"
                  aria-selected={isCurrent}
                  className={`flex cursor-pointer gap-2 rounded-sm px-2 py-0.5 ${isCurrent ? 'bg-selected outline outline-(--color-border-strong)' : ''}`}
                  draggable={!disabled}
                  onDragStart={(event) => {
                    dragStart(event, id);
                  }}
                  onDragOver={allowDrop}
                  onDrop={(event) => {
                    dropInAnswer(event, index);
                  }}
                  onClick={() => {
                    setSelected(id);
                  }}
                >
                  <span
                    className="w-6 shrink-0 text-right text-fg-secondary select-none"
                    aria-hidden="true"
                  >
                    {index + 1}
                  </span>
                  <code className="whitespace-pre">
                    {(shown[index] ?? '').replaceAll('\t', '    ')}
                  </code>
                  <span className="sr-only">
                    , {index + 1}/{order.length}번째 줄
                  </span>
                </li>
              );
            })}
          </ul>
          {order.length === 0 && (
            <p className="m-0 text-fg-secondary type-small">코드 조각을 눌러 여기에 놓으세요.</p>
          )}
          <p id={keysId} className="sr-only">
            위아래 화살표로 줄을 고르고, Alt와 위아래 화살표로 옮겨요. Delete로 코드 조각에
            돌려놓아요.
          </p>
          {!disabled && (
            <div className="flex flex-wrap gap-1" role="group" aria-label="고른 줄 편집">
              <ToolButton
                label="위로 옮기기"
                icon={<ArrowUp size={14} aria-hidden="true" />}
                disabled={current <= 0}
                onClick={() => {
                  moveTo(current, current - 1);
                }}
              />
              <ToolButton
                label="아래로 옮기기"
                icon={<ArrowDown size={14} aria-hidden="true" />}
                disabled={current < 0 || current >= order.length - 1}
                onClick={() => {
                  moveTo(current, current + 1);
                }}
              />
              <ToolButton
                label="조각으로 돌려놓기"
                icon={<Undo2 size={14} aria-hidden="true" />}
                disabled={current < 0}
                onClick={() => {
                  remove(current);
                }}
              />
            </div>
          )}
        </section>
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {spec.checks && spec.checks.length > 0 && (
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

function ToolButton({
  label,
  icon,
  disabled,
  onClick,
}: {
  label: string;
  icon: ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button variant="ghost" size="sm" icon={icon} disabled={disabled} onClick={onClick}>
      {label}
    </Button>
  );
}
