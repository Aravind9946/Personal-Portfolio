import { uploadedFileUpdateSchema } from '@portfolio/shared';
import { useQueryClient } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { ApiError, apiFetch, fallbackErrorMessage } from '../../lib/api';
import { formatBytes } from '../../lib/format';
import { json, queries } from '../../lib/queries/content';
import { overviewQuery } from '../../lib/queries/overview';
import type { UploadedFile } from '../../lib/types';
import { useSaveForm } from '../forms/use-save-form';
import { Button, ConfirmDialog, Field, Modal, Textarea, useToast } from '../ui';
import { fileTypeLabels } from './MediaTile';

/** A file's details: preview, facts, alt text, delete (refused while the site uses it). */
export function FileDetails({ file, onClose }: { file: UploadedFile | null; onClose: () => void }) {
  return (
    <Modal open={file !== null} title="File details" onClose={onClose} wide>
      {file && <FileDetailsBody key={file.id} file={file} onClose={onClose} />}
    </Modal>
  );
}

function FileDetailsBody({ file, onClose }: { file: UploadedFile; onClose: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [usedIn, setUsedIn] = useState<string[] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { form, cardProps } = useSaveForm({
    schema: uploadedFileUpdateSchema,
    values: { altText: file.altText },
    save: async (body) => {
      const saved = await apiFetch<UploadedFile>(
        `/api/admin/uploaded-files/${file.id}`,
        json('PATCH', body),
      );
      queryClient.setQueryData(queries.uploadedFile(file.id).queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ['uploaded-files'] });
    },
  });

  const remove = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiFetch(`/api/admin/uploaded-files/${file.id}`, json('DELETE'));
      void queryClient.invalidateQueries({ queryKey: ['uploaded-files'] });
      void queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });
      toast.success('Deleted.');
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.code === 'FILE_IN_USE') {
        setUsedIn(error.fields?.usedIn ?? []);
      } else {
        setDeleteError(error instanceof ApiError ? error.message : fallbackErrorMessage);
      }
      setConfirming(false);
      setDeleting(false);
    }
  };

  const facts = [
    ['Type', `${fileTypeLabels[file.fileType]} · ${file.fileFormat}`],
    ['Size', formatBytes(file.fileSizeBytes)],
    ...(file.widthPx && file.heightPx
      ? [['Dimensions', `${file.widthPx} × ${file.heightPx} px`]]
      : []),
    [
      'Uploaded',
      new Date(file.createdAt).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    ],
  ];

  return (
    <div className="grid gap-6 sm:grid-cols-[1.2fr_1fr]">
      <div className="overflow-hidden rounded-md border border-border bg-surface-2">
        {file.fileType === 'image' && (
          <img src={file.url} alt={file.altText} className="w-full object-contain" />
        )}
        {file.fileType === 'video' && (
          <video src={file.url} controls preload="metadata" className="w-full">
            <track kind="captions" />
          </video>
        )}
        {file.fileType === 'audio' && <audio src={file.url} controls className="w-full p-3" />}
      </div>
      <div className="flex flex-col gap-4">
        <div>
          <p className="t-body-sm font-medium break-all text-text">{file.originalFileName}</p>
          <a
            href={file.url}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex items-center gap-1 t-small text-muted hover:text-text"
          >
            Open file
            <ExternalLink aria-hidden="true" className="size-3.5" strokeWidth={1.5} />
          </a>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 t-small">
          {facts.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-subtle">{term}</dt>
              <dd className="text-text">{value}</dd>
            </div>
          ))}
        </dl>
        <form
          noValidate
          onSubmit={cardProps.onSubmit}
          aria-label="Edit alt text"
          className="flex flex-col gap-2"
        >
          <Field id="alt-text" label="Alt text" error={form.formState.errors.altText?.message}>
            {({ invalid, ...aria }) => (
              <Textarea
                invalid={invalid}
                rows={3}
                placeholder="Describe the image for people who can't see it."
                {...aria}
                {...form.register('altText')}
              />
            )}
          </Field>
          {cardProps.error && (
            <p role="alert" className="t-small text-danger">
              {cardProps.error}
            </p>
          )}
          <Button
            type="submit"
            variant="primary"
            className="self-end"
            loading={cardProps.saving}
            disabled={!cardProps.dirty}
          >
            Save alt text
          </Button>
        </form>
        <div className="border-t border-border pt-4">
          {usedIn && (
            <div
              role="alert"
              className="mb-3 rounded-sm border border-danger px-3 py-2 t-small text-danger"
            >
              <p>This file is used on the website. Remove it from these places first:</p>
              <ul className="mt-1 list-disc pl-4">
                {usedIn.map((place) => (
                  <li key={place}>{place}</li>
                ))}
              </ul>
            </div>
          )}
          {deleteError && (
            <p role="alert" className="mb-3 t-small text-danger">
              {deleteError}
            </p>
          )}
          <Button variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>
            Delete file
          </Button>
        </div>
      </div>
      <ConfirmDialog
        open={confirming}
        title="Delete this file?"
        message={`“${file.originalFileName}” will be deleted for good. This can't be undone.`}
        confirmLabel="Delete"
        destructive
        busy={deleting}
        onConfirm={() => void remove()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
