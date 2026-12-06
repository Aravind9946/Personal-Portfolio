import type { FileType, PublishStatus, ThemeChoice, View } from '@portfolio/shared';

/** Shapes the admin API returns (database columns in camelCase; docs/PLAN.md §5). */

export interface UploadedFile {
  id: string;
  fileType: FileType;
  fileFormat: string;
  originalFileName: string;
  fileSizeBytes: number;
  widthPx: number | null;
  heightPx: number | null;
  altText: string;
  uploadStatus: 'uploading' | 'ready' | 'rejected';
  url: string;
  createdAt: string;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

export interface WebsiteSettings {
  websiteTitle: string;
  seoDescription: string;
  shareImageId: string | null;
  defaultTheme: ThemeChoice;
  defaultView: View;
  contactEmail: string;
  footerText: string;
  showOpenToWorkBadge: boolean;
  openToWorkBadgeText: string;
  visibleSections: Record<string, boolean>;
}

export interface MyProfile {
  fullName: string;
  greetingText: string;
  profilePhotoId: string | null;
}

export interface HeroSection {
  view: View;
  headlineText: string;
  introParagraph: string;
  mainButtonText: string;
  secondButtonText: string;
  seoPageTitle: string;
  seoPageDescription: string;
  shareImageId: string | null;
  rotatingWords: string[];
  heroNumbers: {
    numberValue: string;
    numberSuffix: string;
    labelText: string;
    autoCalculateFrom: string | null;
  }[];
}

export interface Skill {
  id: string;
  view: View;
  skillName: string;
}

export interface WorkExperience {
  id: string;
  view: View;
  jobTitle: string;
  companyName: string;
  companyNote: string;
  startDate: string | null;
  endDate: string | null;
  isCurrentJob: boolean;
  publishStatus: PublishStatus;
}
