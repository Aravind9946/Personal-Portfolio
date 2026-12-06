import { acceptAttribute, type FileType } from '@portfolio/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { type DragEvent, useRef, useState } from 'react';
import { ApiError, fallbackErrorMessage } from '../../lib/api';
import { queries } from '../../lib/queries/content';
import { overviewQuery } from '../../lib/queries/overview';
import type { UploadedFile } from '../../lib/types';
import { checkFile, uploadFile } from '../../lib/upload';
import { Card, cx, SegmentedControl } from '../ui';

type Filter = 'all' | 'image' | 'video';
const filters = [
  { value: 'all', label: 'All' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
] as const;

interface UploadInProgress {
  key: number;
  name: string;
  progress: number;
}

/** Media library (DESIGN.md §4.3): filter, drop zone, the newest files. */
export function MediaLibraryCard() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<Filter>('all');
  const fileType: FileType | undefined = filter === 'all' ? undefined : filter;
  const { data } = useQuery(queries.uploadedFiles(fileType));
  const [uploads, setUploads] = useState<UploadInProgress[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const uploadAll = async (files: File[]) => {
    setErrors([]);
    for (const file of files) {
      const problem = checkFile(file);
      if (problem) {
        setErrors((all) => [...all, problem]);
        continue;
      }
      const key = Date.now() + Math.random();
      setUploads((all) => [...all, { key, name: file.name, progress: 0 }]);
      try {
        await uploadFile(file, (progress) =>
          setUploads((all) => all.map((item) => (item.key === key ? { ...item, progress } : item))),
        );
      } catch (cause) {
        const message = cause instanceof ApiError ? cause.message : fallbackErrorMessage;
        setErrors((all) => [...all, `${file.name}: ${message}`]);
      } finally {
        setUploads((all) => all.filter((item) => item.key !== key));
      }
    }
    void queryClient.invalidateQueries({ queryKey: ['uploaded-files'] });
    void queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    void uploadAll([...event.dataTransfer.files]);
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="t-card-title text-text">Media library</h2>
        <SegmentedControl label="Show" options={filters} value={filter} onChange={setFilter} />
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <li>
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cx(
              'flex aspect-[4/3] h-full w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed p-3 text-center transition-colors',
              dragging
                ? 'border-accent bg-accent-tint'
                : 'border-accent-tint-border bg-accent-tint-2',
            )}
          >
            <Upload
              aria-hidden="true"
              className="mb-1 size-5 text-accent-text light:text-accent"
              strokeWidth={1.5}
            />
            <p className="t-body-sm font-semibold text-text">Drop images or videos</p>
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
              accept={acceptAttribute}
              className="sr-only"
              tabIndex={-1}
              aria-label="Upload files"
              onChange={(event) => {
                void uploadAll([...(event.target.files ?? [])]);
                event.target.value = '';
              }}
            />
          </div>
        </li>
        {uploads.map((item) => (
          <li key={item.key}>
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
          </li>
        ))}
        {data?.items.map((file) => (
          <li key={file.id}>
            <MediaTile file={file} />
          </li>
        ))}
      </ul>

      {errors.length > 0 && (
        <ul role="alert" className="mt-3 flex flex-col gap-1">
          {errors.map((message) => (
            <li key={message} className="t-small text-danger">
              {message}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const badgeStyles: Record<FileType, string> = {
  image: 'bg-accent-tint text-accent-text',
  video: 'bg-ember-tint text-ember-text',
  audio: 'bg-surface-3 text-muted',
};
const badgeLabels: Record<FileType, string> = { image: 'Image', video: 'Video', audio: 'Audio' };

function MediaTile({ file }: { file: UploadedFile }) {
  return (
    <figure className="relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-md border border-border bg-surface-2 p-2">
      {file.fileType === 'image' && (
        <img
          src={file.url}
          alt={file.altText}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
      )}
      <span
        className={cx(
          'relative self-start rounded-xs px-1.5 py-0.5 t-small leading-none',
          badgeStyles[file.fileType],
        )}
      >
        {badgeLabels[file.fileType]}
      </span>
      <figcaption className="relative truncate rounded-xs bg-surface-2/80 px-1 t-small text-muted">
        {file.originalFileName}
      </figcaption>
    </figure>
  );
}
