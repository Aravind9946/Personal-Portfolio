import { allowedFileFormats, type FileType } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ImageIcon, Music, Video } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { queries } from '../../lib/queries/content';
import { MediaTile } from '../media/MediaTile';
import { useUploads } from '../media/use-uploads';
import { Button, cx, Modal } from '../ui';

const typesOf = (fileType: FileType) =>
  Object.entries(allowedFileFormats)
    .filter(([, rules]) => rules.fileType === fileType)
    .map(([type]) => type);

export const imageTypes = typesOf('image');

const icons = { image: ImageIcon, video: Video, audio: Music };

/**
 * A file field: preview, upload a new file or choose one already in the library, remove.
 * Holds an uploaded file id.
 */
export function MediaPicker({
  label,
  value,
  onChange,
  fileType = 'image',
  round = false,
}: {
  label: string;
  value: string | null;
  onChange: (fileId: string | null) => void;
  fileType?: FileType;
  round?: boolean;
}) {
  const queryClient = useQueryClient();
  const labelId = useId();
  const input = useRef<HTMLInputElement>(null);
  const allowed = typesOf(fileType);
  const { uploads, errors, uploadAll } = useUploads(allowed);
  const [choosing, setChoosing] = useState(false);
  const { data: file } = useQuery({
    ...queries.uploadedFile(value ?? ''),
    enabled: Boolean(value),
    // A missing file just shows no preview.
    throwOnError: false,
  });
  const busy = uploads.length > 0;
  const Icon = icons[fileType];

  const upload = async (picked: File | undefined) => {
    if (!picked) return;
    const [uploaded] = await uploadAll([picked]);
    if (!uploaded) return;
    queryClient.setQueryData(queries.uploadedFile(uploaded.id).queryKey, uploaded);
    onChange(uploaded.id);
  };

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-2">
      <span id={labelId} className="t-label text-text">
        {label}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        <div
          className={cx(
            'grid shrink-0 place-items-center overflow-hidden border border-border bg-surface-2',
            round ? 'size-20 rounded-full border-2 border-accent' : 'h-20 w-32 rounded-md',
          )}
        >
          {file && fileType === 'image' ? (
            <img src={file.url} alt={file.altText || label} className="size-full object-cover" />
          ) : (
            <Icon aria-hidden="true" className="size-5 text-subtle" strokeWidth={1.5} />
          )}
        </div>
        {file && fileType !== 'image' && (
          <a
            href={file.url}
            target="_blank"
            rel="noreferrer"
            className="max-w-48 truncate t-small text-muted hover:text-text"
          >
            {file.originalFileName}
          </a>
        )}
        <input
          ref={input}
          type="file"
          accept={allowed.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-label={`Upload ${label.toLowerCase()}`}
          onChange={(event) => {
            void upload(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
        <Button loading={busy} onClick={() => input.current?.click()}>
          {value ? 'Replace' : `Upload ${fileType}`}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => setChoosing(true)}>
          Choose from library
        </Button>
        {value && (
          <Button variant="ghost" disabled={busy} onClick={() => onChange(null)}>
            Remove
          </Button>
        )}
      </div>
      {errors.map((message) => (
        <p key={message} className="t-small text-danger">
          {message}
        </p>
      ))}
      <LibraryChooser
        open={choosing}
        title={`Choose ${label.toLowerCase()}`}
        fileType={fileType}
        selectedId={value}
        onClose={() => setChoosing(false)}
        onChoose={(id) => {
          onChange(id);
          setChoosing(false);
        }}
      />
    </div>
  );
}

/** Kept for the screens built before video and audio fields existed. */
export function ImagePicker(props: Omit<Parameters<typeof MediaPicker>[0], 'fileType'>) {
  return <MediaPicker {...props} fileType="image" />;
}

function LibraryChooser({
  open,
  title,
  fileType,
  selectedId,
  onClose,
  onChoose,
}: {
  open: boolean;
  title: string;
  fileType: FileType;
  selectedId: string | null;
  onClose: () => void;
  onChoose: (id: string) => void;
}) {
  const { data, isPending } = useQuery({
    ...queries.uploadedFiles(fileType, 50),
    enabled: open,
    throwOnError: false,
  });
  return (
    <Modal open={open} title={title} onClose={onClose} wide>
      {isPending ? (
        <p className="t-body-sm text-muted">Loading…</p>
      ) : data?.items.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {data.items.map((file) => (
            <li key={file.id}>
              <button
                type="button"
                aria-label={`Choose ${file.originalFileName}`}
                aria-pressed={file.id === selectedId}
                onClick={() => onChoose(file.id)}
                className="block w-full rounded-md text-left"
              >
                <MediaTile file={file} selected={file.id === selectedId} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="t-body-sm text-muted">No {fileType} files yet. Upload one instead.</p>
      )}
    </Modal>
  );
}
