import type {
  ChipColour,
  ReadStatus,
  ReasonForContact,
  CreatorLinkType,
  FileType,
  PublishStatus,
  SectionName,
  ThemeChoice,
  View,
  WorkType,
} from '@portfolio/shared';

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
  description?: string;
  skillGroupId?: string | null;
  scrollingRow?: 1 | 2 | null;
  showAsCard?: boolean;
  chipColour?: ChipColour;
}

export interface SkillGroup {
  id: string;
  view: View;
  groupName: string;
  introText: string;
}

export interface DevProject {
  id: string;
  projectTitle: string;
  urlName: string;
  shortSummary: string;
  fullDetails: string;
  technologiesUsed: string[];
  sourceCodeUrl: string;
  liveDemoUrl: string;
  coverImageId: string | null;
  isFeatured: boolean;
  publishStatus: PublishStatus;
}

export interface CreativeWork {
  id: string;
  workType: WorkType;
  title: string;
  creditsText: string;
  videoFileId: string | null;
  thumbnailImageId: string | null;
  audioFileId: string | null;
  externalVideoUrl: string;
  placeholderColourStart: string | null;
  placeholderColourEnd: string | null;
  isNowSinging: boolean;
  publishStatus: PublishStatus;
}

export interface BeforeAfterShowcase {
  smallHeading: string;
  mainHeading: string;
  description: string;
  beforeImageId: string | null;
  afterImageId: string | null;
  beforeCaption: string;
  afterCaption: string;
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

export interface WorkHighlight {
  id: string;
  title: string;
  description: string;
}

/** One job with everything the entry form edits (GET /work-experience/:id). */
export interface WorkExperienceEntry extends WorkExperience {
  extraInfo: string;
  shortDescription: string;
  badgeText: string;
  isOpenByDefault: boolean;
  highlights: WorkHighlight[];
}

export interface SectionText {
  view: View;
  sectionName: SectionName;
  smallHeading: string;
  mainHeading: string;
  paragraphs: string[];
  extraDetails: Record<string, string>;
}

export interface AboutTerminalCommand {
  id: string;
  commandText: string;
  outputLines: string[];
  isShownFirst: boolean;
}

export interface CreatorLink {
  id: string;
  linkType: CreatorLinkType;
  title: string;
  subtitle: string;
  linkUrl: string;
}

export interface CreatorPassion {
  id: string;
  passionName: string;
  description: string;
  isShownFirst: boolean;
}

export interface ContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  reasonForContact: ReasonForContact;
  interestedIn: View;
  messageText: string;
  readStatus: ReadStatus;
  senderBrowser: string | null;
  receivedAt: string;
}
