import { LoaderCircle } from 'lucide-react';
import { cx } from './cx';

export function Spinner({ className }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      strokeWidth={1.5}
      className={cx('size-4 animate-spin motion-reduce:animate-none', className)}
    />
  );
}
