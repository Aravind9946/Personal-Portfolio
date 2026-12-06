import { X } from 'lucide-react';

/** Admin tag with a remove button (DESIGN.md §5 "Tag"). */
export function Tag({
  children,
  onRemove,
  removeLabel,
}: {
  children: string;
  onRemove?: () => void;
  removeLabel?: string;
}) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-accent-tint pr-1.5 pl-3 t-chip text-text light:text-accent-text">
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? `Remove ${children}`}
          className="grid size-5 place-items-center rounded-full text-muted hover:bg-surface-3 hover:text-text light:text-accent-text"
        >
          <X aria-hidden="true" className="size-3" strokeWidth={2} />
        </button>
      )}
    </span>
  );
}
