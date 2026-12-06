import { allowedFileFormats } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ImageIcon } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { ApiError, fallbackErrorMessage } from '../../lib/api';
import { queries } from '../../lib/queries/content';
import { overviewQuery } from '../../lib/queries/overview';
import { checkFile, uploadFile } from '../../lib/upload';
import { Button, cx } from '../ui';

export const imageTypes = Object.entries(allowedFileFormats)
  .filter(([, rules]) => rules.fileType === 'image')
  .map(([type]) => type);

/** An image field: preview, upload a new image, remove. Holds an uploaded file id. */
export function ImagePicker({
  label,
  value,
  onChange,
  round = false,
}: {
  label: string;
  value: string | null;
  onChange: (fileId: string | null) => void;
  round?: boolean;
}) {
  const queryClient = useQueryClient();
  const labelId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: file } = useQuery({
    ...queries.uploadedFile(value ?? ''),
    enabled: Boolean(value),
  });

  const choose = async (picked: File | undefined) => {
    if (!picked) return;
    const problem = checkFile(picked, imageTypes);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      const uploaded = await uploadFile(picked);
      queryClient.setQueryData(queries.uploadedFile(uploaded.id).queryKey, uploaded);
      void queryClient.invalidateQueries({ queryKey: ['uploaded-files'] });
      void queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
      onChange(uploaded.id);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : fallbackErrorMessage);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2">
      <span id={labelId} className="t-label text-text">
        {label}
      </span>
      <div className="flex items-center gap-4">
        <div
          className={cx(
            'grid shrink-0 place-items-center overflow-hidden border border-border bg-surface-2',
            round ? 'size-20 rounded-full border-2 border-accent' : 'h-20 w-32 rounded-md',
          )}
        >
          {file ? (
            <img src={file.url} alt={file.altText || label} className="size-full object-cover" />
          ) : (
            <ImageIcon aria-hidden="true" className="size-5 text-subtle" strokeWidth={1.5} />
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept={imageTypes.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-label={`Upload ${label.toLowerCase()}`}
          onChange={(event) => void choose(event.target.files?.[0])}
        />
        <Button loading={busy} onClick={() => input.current?.click()}>
          {value ? 'Replace' : 'Upload image'}
        </Button>
        {value && (
          <Button variant="ghost" disabled={busy} onClick={() => onChange(null)}>
            Remove
          </Button>
        )}
      </div>
      {error && <p className="t-small text-danger">{error}</p>}
    </div>
  );
}
