import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, fallbackErrorMessage } from '../../lib/api';
import { overviewQuery } from '../../lib/queries/overview';
import type { UploadedFile } from '../../lib/types';
import { checkFile, uploadFile } from '../../lib/upload';

export interface UploadInProgress {
  key: number;
  name: string;
  progress: number;
}

/** Uploads files one after another, with progress and a message per failed file. */
export function useUploads(allowedTypes?: readonly string[]) {
  const queryClient = useQueryClient();
  const [uploads, setUploads] = useState<UploadInProgress[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const uploadAll = async (files: File[]): Promise<UploadedFile[]> => {
    setErrors([]);
    const done: UploadedFile[] = [];
    for (const file of files) {
      const problem = checkFile(file, allowedTypes);
      if (problem) {
        setErrors((all) => [...all, problem]);
        continue;
      }
      const key = Date.now() + Math.random();
      setUploads((all) => [...all, { key, name: file.name, progress: 0 }]);
      try {
        done.push(
          await uploadFile(file, (progress) =>
            setUploads((all) =>
              all.map((item) => (item.key === key ? { ...item, progress } : item)),
            ),
          ),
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
    return done;
  };

  return { uploads, errors, uploadAll };
}
