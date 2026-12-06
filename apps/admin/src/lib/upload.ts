import {
  type AllowedFileFormat,
  allowedFileFormats,
  type StartUploadResponse,
} from '@portfolio/shared';
import { ApiError, apiFetch, readErrorBody } from './api';
import { apiBaseUrl } from './config';
import type { UploadedFile } from './types';

const isAllowedFormat = (type: string): type is AllowedFileFormat => type in allowedFileFormats;

/** Checks type and size in the browser first, so a wrong file fails before any upload. */
export function checkFile(file: File, allowedTypes?: readonly string[]): string | null {
  if (!isAllowedFormat(file.type) || (allowedTypes && !allowedTypes.includes(file.type))) {
    return `${file.name}: this file type can't be uploaded.`;
  }
  if (file.size > allowedFileFormats[file.type].maxBytes) {
    const limitMb = allowedFileFormats[file.type].maxBytes / (1024 * 1024);
    return `${file.name}: the file is larger than ${limitMb} MB.`;
  }
  return null;
}

/** The local driver uploads to our own API (with the cookie); R2 is a signed URL (no cookie). */
function resolveUploadUrl(uploadUrl: string): { url: string; withCredentials: boolean } {
  const url = new URL(uploadUrl, window.location.origin);
  if (url.pathname.startsWith('/api/admin/uploaded-files/')) {
    return { url: `${apiBaseUrl}${url.pathname}`, withCredentials: true };
  }
  return { url: url.href, withCredentials: false };
}

/** PUT with XMLHttpRequest, because fetch has no upload progress events (docs/PLAN.md §9). */
function putWithProgress(
  target: StartUploadResponse,
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<void> {
  const { url, withCredentials } = resolveUploadUrl(target.uploadUrl);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.withCredentials = withCredentials;
    for (const [name, value] of Object.entries(target.headers)) xhr.setRequestHeader(name, value);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // not JSON (e.g. an R2 XML error)
      }
      reject(readErrorBody(xhr.status, body));
    };
    xhr.onerror = () => reject(new ApiError(0, 'NETWORK_ERROR', `${file.name}: upload failed.`));
    xhr.send(file);
  });
}

/** Start → PUT the bytes → finish (the API checks the real file type). Returns the ready file. */
export async function uploadFile(
  file: File,
  onProgress?: (fraction: number) => void,
): Promise<UploadedFile> {
  const target = await apiFetch<StartUploadResponse>('/api/admin/uploaded-files', {
    method: 'POST',
    body: JSON.stringify({
      originalFileName: file.name,
      fileFormat: file.type,
      fileSizeBytes: file.size,
    }),
  });
  await putWithProgress(target, file, onProgress);
  return apiFetch<UploadedFile>(`/api/admin/uploaded-files/${target.fileId}/finish`, {
    method: 'POST',
  });
}
