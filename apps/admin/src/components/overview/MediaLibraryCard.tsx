import type { FileType } from '@portfolio/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { queries } from '../../lib/queries/content';
import { MediaTile } from '../media/MediaTile';
import { UploadDropZone, UploadErrors, UploadProgressTile } from '../media/UploadDropZone';
import { useUploads } from '../media/use-uploads';
import { Card, SegmentedControl } from '../ui';

type Filter = 'all' | 'image' | 'video';
const filters = [
  { value: 'all', label: 'All' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
] as const;

/** Media library (DESIGN.md §4.3): filter, drop zone, the newest files. */
export function MediaLibraryCard() {
  const [filter, setFilter] = useState<Filter>('all');
  const fileType: FileType | undefined = filter === 'all' ? undefined : filter;
  const { data } = useQuery(queries.uploadedFiles(fileType));
  const { uploads, errors, uploadAll } = useUploads();

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="t-card-title text-text">
          <Link to="/media-library" className="hover:text-accent">
            Media library
          </Link>
        </h2>
        <SegmentedControl label="Show" options={filters} value={filter} onChange={setFilter} />
      </div>

      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <li>
          <UploadDropZone onFiles={(files) => void uploadAll(files)} />
        </li>
        {uploads.map((item) => (
          <li key={item.key}>
            <UploadProgressTile item={item} />
          </li>
        ))}
        {data?.items.map((file) => (
          <li key={file.id}>
            <MediaTile file={file} />
          </li>
        ))}
      </ul>
      <UploadErrors errors={errors} />
    </Card>
  );
}
