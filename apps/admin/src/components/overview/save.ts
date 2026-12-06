import {
  heroSectionInputSchema,
  myProfileInputSchema,
  type View,
  websiteSettingsInputSchema,
} from '@portfolio/shared';
import type { QueryClient } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import type { HeroSection, MyProfile, WebsiteSettings } from '../../lib/types';

/**
 * The single-row endpoints replace the whole row, so each save sends the saved row with one
 * field changed. Unknown keys are dropped by the shared schema.
 */

export async function saveMyProfile(queryClient: QueryClient, change: Partial<MyProfile>) {
  const current = await queryClient.ensureQueryData(queries.myProfile);
  const body = myProfileInputSchema.parse({
    fullName: '',
    greetingText: '',
    profilePhotoId: null,
    ...current,
    ...change,
  });
  const saved = await apiFetch<MyProfile>('/api/admin/my-profile', json('PUT', body));
  queryClient.setQueryData(queries.myProfile.queryKey, saved);
  return saved;
}

export async function saveWebsiteSettings(
  queryClient: QueryClient,
  change: Partial<WebsiteSettings>,
) {
  const current = await queryClient.ensureQueryData(queries.websiteSettings);
  if (!current) throw new Error('Website settings are missing: run the seed first.');
  const body = websiteSettingsInputSchema.parse({ ...current, ...change });
  const saved = await apiFetch<WebsiteSettings>('/api/admin/website-settings', json('PUT', body));
  queryClient.setQueryData(queries.websiteSettings.queryKey, saved);
  return saved;
}

export async function saveHeroHeadline(queryClient: QueryClient, view: View, headlineText: string) {
  const query = queries.heroSection(view);
  const current = await queryClient.ensureQueryData(query);
  const body = heroSectionInputSchema.parse({
    introParagraph: '',
    mainButtonText: '',
    secondButtonText: '',
    seoPageTitle: '',
    seoPageDescription: '',
    shareImageId: null,
    rotatingWords: [],
    heroNumbers: [],
    ...current,
    headlineText,
  });
  const saved = await apiFetch<HeroSection>(`/api/admin/hero-section/${view}`, json('PUT', body));
  queryClient.setQueryData(query.queryKey, saved);
  return saved;
}
