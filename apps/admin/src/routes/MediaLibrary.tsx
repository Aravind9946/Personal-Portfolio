import type { FileType } from '@portfolio/shared';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { FileDetails } from '../components/media/FileDetails';
import { MediaTile } from '../components/media/MediaTile';
import {
  UploadDropZone,
  UploadErrors,
  UploadProgressTile,
} from '../components/media/UploadDropZone';
import { useUploads } from '../components/media/use-uploads';
import { Button, Card, Input, SegmentedControl } from '../components/ui';
import { apiFetch } from '../lib/api';
import type { Page, UploadedFile } from '../lib/types';

type Filter = 'all' | FileType;
const filters = [
  { value: 'all', label: 'All' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
  { value: 'audio', label: 'Audio' },
] as const;
const pageSize = 30;

/** Waits until typing pauses before searching. */
function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/** Media library (DESIGN.md §4.4): upload, filter, search, alt text, delete. */
export function MediaLibrary() {
  const [filter, setFilter] = useState<Filter>('all');
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText.trim());
  const [selected, setSelected] = useState<UploadedFile | null>(null);
  const { uploads, errors, uploadAll } = useUploads();
  const fileType = filter === 'all' ? undefined : filter;

  const files = useInfiniteQuery({
    queryKey: ['uploaded-files', 'library', { fileType, search }],
    initialPageParam: '',
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ limit: String(pageSize) });
      if (fileType) params.set('fileType', fileType);
      if (search) params.set('search', search);
      if (pageParam) params.set('cursor', pageParam);
      return apiFetch<Page<UploadedFile>>(`/api/admin/uploaded-files?${params}`);
    },
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const items = files.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Media library" />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl label="Show" options={filters} value={filter} onChange={setFilter} />
          <div className="relative w-full sm:w-64">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
              strokeWidth={1.5}
            />
            <Input
              type="search"
              aria-label="Search by file name"
              placeholder="Search by file name"
              className="h-10 pl-9"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </div>
        </div>
        <ul
          aria-label="Files"
          className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          <li>
            <UploadDropZone
              title="Drop images, videos or audio"
              onFiles={(picked) => void uploadAll(picked)}
            />
          </li>
          {uploads.map((item) => (
            <li key={item.key}>
              <UploadProgressTile item={item} />
            </li>
          ))}
          {items.map((file) => (
            <li key={file.id}>
              <button
                type="button"
                aria-label={`Details of ${file.originalFileName}`}
                onClick={() => setSelected(file)}
                className="block w-full rounded-md text-left"
              >
                <MediaTile file={file} />
              </button>
            </li>
          ))}
        </ul>
        <UploadErrors errors={errors} />
        {files.isSuccess && items.length === 0 && (
          <p className="mt-4 t-body-sm text-muted">
            {search ? `No files match “${search}”.` : 'No files yet. Drop some above.'}
          </p>
        )}
        {files.hasNextPage && (
          <div className="mt-4 flex justify-center">
            <Button loading={files.isFetchingNextPage} onClick={() => void files.fetchNextPage()}>
              Load more
            </Button>
          </div>
        )}
      </Card>
      <FileDetails file={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
