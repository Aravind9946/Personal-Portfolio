import type { FileType, LatestPublishResponse, View } from '@portfolio/shared';
import { queryOptions } from '@tanstack/react-query';
import { apiFetch } from '../api';
import type {
  HeroSection,
  MyProfile,
  Page,
  SectionText,
  Skill,
  UploadedFile,
  WebsiteSettings,
  WorkExperience,
  WorkExperienceEntry,
} from '../types';

/** One query per resource; keys start with the resource name (docs/PLAN.md §9). */
export const queries = {
  websiteSettings: queryOptions({
    queryKey: ['website-settings'],
    queryFn: () => apiFetch<WebsiteSettings | null>('/api/admin/website-settings'),
  }),
  myProfile: queryOptions({
    queryKey: ['my-profile'],
    queryFn: () => apiFetch<MyProfile | null>('/api/admin/my-profile'),
  }),
  heroSection: (view: View) =>
    queryOptions({
      queryKey: ['hero-section', view],
      queryFn: () => apiFetch<HeroSection | null>(`/api/admin/hero-section/${view}`),
    }),
  skills: (view: View) =>
    queryOptions({
      queryKey: ['skills', view],
      queryFn: async () =>
        (await apiFetch<{ items: Skill[] }>(`/api/admin/skills?view=${view}`)).items,
    }),
  workExperience: (view: View) =>
    queryOptions({
      queryKey: ['work-experience', view],
      queryFn: async () =>
        (await apiFetch<{ items: WorkExperience[] }>(`/api/admin/work-experience?view=${view}`))
          .items,
    }),
  uploadedFiles: (fileType?: FileType, limit = 9) =>
    queryOptions({
      queryKey: ['uploaded-files', { fileType, limit }],
      queryFn: () => {
        const params = new URLSearchParams({ limit: String(limit) });
        if (fileType) params.set('fileType', fileType);
        return apiFetch<Page<UploadedFile>>(`/api/admin/uploaded-files?${params}`);
      },
    }),
  uploadedFile: (id: string) =>
    queryOptions({
      queryKey: ['uploaded-files', id],
      queryFn: () => apiFetch<UploadedFile>(`/api/admin/uploaded-files/${id}`),
    }),
  sectionTexts: (view: View) =>
    queryOptions({
      queryKey: ['section-texts', view],
      queryFn: async () =>
        (await apiFetch<{ items: SectionText[] }>(`/api/admin/section-texts?view=${view}`)).items,
    }),
  workExperienceEntry: (id: string) =>
    queryOptions({
      queryKey: ['work-experience', 'entry', id],
      queryFn: () => apiFetch<WorkExperienceEntry>(`/api/admin/work-experience/${id}`),
    }),
  /** An ordered list (`GET /api/admin/<resource>`), per side when `view` is given. */
  list: <Row>(resource: string, view?: View) =>
    queryOptions({
      queryKey: view ? [resource, view] : [resource],
      queryFn: async () =>
        (await apiFetch<{ items: Row[] }>(`/api/admin/${resource}${view ? `?view=${view}` : ''}`))
          .items,
    }),
  latestPublish: queryOptions({
    queryKey: ['publish', 'latest'],
    queryFn: () => apiFetch<LatestPublishResponse>('/api/admin/publish/latest'),
  }),
};

/** JSON body helper for mutations. */
export const json = (method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});
