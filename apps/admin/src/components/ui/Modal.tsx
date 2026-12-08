import { X } from 'lucide-react';
import { type ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from './Button';
import { cx } from './cx';

/**
 * A dialog on a dimmed backdrop (same look as ConfirmDialog). Escape or the close button closes
 * it; focus moves into it and returns afterwards.
 */
export function Modal({
  open,
  title,
  onClose,
  children,
  wide = false,
  placement = 'center',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
  /** `right`: a full-height sheet from the right edge (detail drawers). */
  placement?: 'center' | 'right';
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className={cx(
        'fixed inset-0 z-50 grid',
        placement === 'right' ? 'justify-items-end' : 'place-items-center p-4',
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-bg/70" onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          'relative flex w-full flex-col border border-border bg-surface shadow-lg outline-none',
          placement === 'right'
            ? 'h-dvh max-w-lg border-y-0 border-r-0'
            : cx('max-h-[85dvh] rounded-lg', wide ? 'max-w-3xl' : 'max-w-md'),
        )}
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
          <h2 id={titleId} className="t-card-title text-text">
            {title}
          </h2>
          <Button size="icon" variant="ghost" aria-label="Close" onClick={onClose}>
            <X aria-hidden="true" className="size-4" strokeWidth={1.5} />
          </Button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}
