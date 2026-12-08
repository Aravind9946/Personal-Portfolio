import type { FileType } from '@portfolio/shared';
import { Music, Video } from 'lucide-react';
import type { UploadedFile } from '../../lib/types';
import { cx } from '../ui';

const badgeStyles: Record<FileType, string> = {
  image: 'bg-accent-tint text-accent-text',
  video: 'bg-ember-tint text-ember-text',
  audio: 'bg-surface-3 text-muted',
};
export const fileTypeLabels: Record<FileType, string> = {
  image: 'Image',
  video: 'Video',
  audio: 'Audio',
};

/** A file in a grid: image preview (or an icon), type badge, file name. */
export function MediaTile({ file, selected = false }: { file: UploadedFile; selected?: boolean }) {
  const Icon = file.fileType === 'video' ? Video : Music;
  return (
    <figure
      className={cx(
        'relative flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-md border bg-surface-2 p-2',
        selected ? 'border-accent ring-2 ring-accent' : 'border-border',
      )}
    >
      {file.fileType === 'image' ? (
        <img
          src={file.url}
          alt={file.altText}
          loading="lazy"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <Icon
          aria-hidden="true"
          className="absolute inset-0 m-auto size-6 text-subtle"
          strokeWidth={1.5}
        />
      )}
      <span
        className={cx(
          'relative self-start rounded-xs px-1.5 py-0.5 t-small leading-none',
          badgeStyles[file.fileType],
        )}
      >
        {fileTypeLabels[file.fileType]}
      </span>
      <figcaption className="relative truncate rounded-xs bg-surface-2/80 px-1 t-small text-muted">
        {file.originalFileName}
      </figcaption>
    </figure>
  );
}
