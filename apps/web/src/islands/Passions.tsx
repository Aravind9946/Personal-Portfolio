import { useState } from 'react';

export interface Passion {
  id: string;
  passionName: string;
  description: string;
}

interface Props {
  title: string;
  passions: Passion[];
  firstId?: string;
}

/** "Tap a passion" (DESIGN.md §3.3): pick a chip to read about it below. */
export function Passions({ title, passions, firstId }: Props) {
  const [selectedId, setSelectedId] = useState(firstId ?? passions[0]?.id);
  const selected = passions.find((passion) => passion.id === selectedId) ?? passions[0];
  if (!selected) return null;

  return (
    <div className="rounded-lg border border-border bg-surface p-5 shadow-md md:p-6">
      <p className="t-eyebrow text-accent-text">{title}</p>
      <div role="radiogroup" aria-label={title} className="mt-4 flex flex-wrap gap-2">
        {passions.map((passion, index) => {
          const checked = passion.id === selected.id;
          return (
            <button
              key={passion.id}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => setSelectedId(passion.id)}
              onKeyDown={(event) => {
                const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
                if (!step) return;
                event.preventDefault();
                const next = passions[(index + step + passions.length) % passions.length]!;
                setSelectedId(next.id);
                const buttons = event.currentTarget.parentElement?.querySelectorAll('button');
                buttons?.[passions.indexOf(next)]?.focus();
              }}
              className="rounded-full border border-border bg-surface px-4 py-2 t-chip text-muted transition-colors hover:text-text aria-checked:border-transparent aria-checked:bg-pill aria-checked:text-pill-fg"
            >
              {passion.passionName}
            </button>
          );
        })}
      </div>
      <p className="mt-5 t-body-sm text-muted" aria-live="polite">
        <strong className="font-semibold text-text">{selected.passionName}.</strong>
        {selected.description && <> {selected.description}</>}
      </p>
    </div>
  );
}
