import { acceptAttribute } from '@portfolio/shared';
import { Upload } from 'lucide-react';
import { type DragEvent, useRef, useState } from 'react';
import { cx } from '../ui';
import type { UploadInProgress } from './use-uploads';

/** Drop zone tile ("Drop images or videos / or browse files"), DESIGN.md §4.3. */
export function UploadDropZone({
  onFiles,
  title = 'Drop images or videos',
  accept = acceptAttribute,
}: {
  onFiles: (files: File[]) => void;
  title?: string;
  accept?: string;
}) {
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    onFiles([...event.dataTransfer.files]);
  };
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cx(
        'flex aspect-[4/3] h-full w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed p-3 text-center transition-colors',
        dragging ? 'border-accent bg-accent-tint' : 'border-accent-tint-border bg-accent-tint-2',
      )}
    >
      <Upload
        aria-hidden="true"
        className="mb-1 size-5 text-accent-text light:text-accent"
        strokeWidth={1.5}
      />
      <p className="t-body-sm font-semibold text-text">{title}</p>
      <button
        type="button"
        onClick={() => fileInput.current?.click()}
        className="t-small text-muted underline-offset-4 hover:text-text hover:underline"
      >
        or browse files
      </button>
      <input
        ref={fileInput}
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-label="Upload files"
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = '';
        }}
      />
    </div>
  );
}

/** A file being uploaded, with its progress bar. */
export function UploadProgressTile({ item }: { item: UploadInProgress }) {
  return (
    <div className="flex aspect-[4/3] flex-col justify-end gap-2 rounded-md border border-border bg-surface-2 p-3">
      <p className="truncate t-small text-muted">{item.name}</p>
      <div
        role="progressbar"
        aria-label={`Uploading ${item.name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(item.progress * 100)}
        className="h-1 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full bg-accent" style={{ width: `${item.progress * 100}%` }} />
      </div>
    </div>
  );
}

export function UploadErrors({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;
  return (
    <ul role="alert" className="mt-3 flex flex-col gap-1">
      {errors.map((message) => (
        <li key={message} className="t-small text-danger">
          {message}
        </li>
      ))}
    </ul>
  );
}
