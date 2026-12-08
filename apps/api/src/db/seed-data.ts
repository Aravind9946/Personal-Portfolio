/**
 * Starting content for a fresh database: the copy from docs/DESIGN.md §3, word for word.
 * Bracketed placeholders ([N], [BRAND], [YOUR EMAIL], …) are kept on purpose (DESIGN.md Q21):
 * real values are entered in the admin. Line breaks in headings are stored as "\n".
 */
import type { View } from '@portfolio/shared';
import type {
  aboutTerminalCommands,
  beforeAfterShowcase,
  creativeWorks,
  creatorLinks,
  creatorPassions,
  heroNumbers,
  heroSection,
  myProfile,
  sectionTexts,
  skills,
  socialMediaLinks,
  websiteSettings,
  workExperience,
  workExperienceHighlights,
} from './schema';

type New<T extends { $inferInsert: unknown }> = T['$inferInsert'];

export const websiteSettingsSeed: New<typeof websiteSettings> = {
  websiteTitle: 'Aravind',
  seoDescription: '',
  defaultTheme: 'dark',
  defaultView: 'developer',
  contactEmail: '[YOUR EMAIL]',
  footerText: 'Built with care (and a little AI)',
  showOpenToWorkBadge: false,
  openToWorkBadgeText: 'Open to developer roles',
  visibleSections: {
    'developer.about': true,
    'developer.experience': true,
    'developer.projects': true,
    'developer.skills': true,
    'developer.contact': true,
    'creator.about': true,
    'creator.experience': true,
    'creator.selected_work': true,
    'creator.before_after': true,
    'creator.skills': true,
    'creator.contact': true,
  },
};

export const socialMediaLinksSeed: New<typeof socialMediaLinks>[] = [
  { platformName: 'github', buttonText: 'GitHub', mobileButtonText: 'GitHub' },
  { platformName: 'linkedin', buttonText: 'LinkedIn', mobileButtonText: 'LinkedIn' },
  { platformName: 'youtube', buttonText: 'YouTube', mobileButtonText: 'YouTube' },
  { platformName: 'instagram', buttonText: 'Instagram', mobileButtonText: 'Insta' },
];

export const myProfileSeed: New<typeof myProfile> = {
  fullName: 'Aravind',
  greetingText: "Hi, I'm Aravind.",
};

const developerLead =
  'A software developer with 2.8 years of building ERP systems, Node.js apps and AI-assisted tools. Fast learner, database-minded, AI-native.';
const creatorLead =
  'Singer, actor and filmmaker. I make reels, ads and short films, blend AI shots with real footage for cinematic VFX, and explain science in Malayalam.';

export const heroSectionSeed: New<typeof heroSection>[] = [
  {
    view: 'developer',
    headlineText: 'I build with code.',
    introParagraph: developerLead,
    mainButtonText: 'Explore my dev work',
    secondButtonText: "Let's connect",
    seoPageDescription: developerLead,
  },
  {
    view: 'creator',
    headlineText: 'I tell stories.',
    introParagraph: creatorLead,
    mainButtonText: 'Explore my creative work',
    secondButtonText: "Let's connect",
    seoPageDescription: creatorLead,
  },
];

export const heroRotatingWordsSeed: Record<View, string[]> = {
  developer: ['Node.js developer', 'SQL problem-solver', 'AI-native builder', 'DevOps tinkerer'],
  creator: ['Singer', 'Filmmaker', 'AI video artist', 'Actor'],
};

type HeroNumber = Pick<New<typeof heroNumbers>, 'numberValue' | 'numberSuffix' | 'labelText'>;
export const heroNumbersSeed: Record<View, HeroNumber[]> = {
  developer: [
    { numberValue: '2.8', numberSuffix: 'yrs', labelText: 'Professional experience' },
    { numberValue: '15', numberSuffix: '+', labelText: 'Tools & technologies' },
    { numberValue: '[N]', numberSuffix: '+', labelText: 'Node.js projects' },
    { numberValue: '3', numberSuffix: '', labelText: 'AI assistants, daily' },
  ],
  creator: [
    { numberValue: '[N]', numberSuffix: '+', labelText: 'Songs posted' },
    { numberValue: '[N]', numberSuffix: '+', labelText: 'Reels & short films' },
    { numberValue: '[N]', numberSuffix: '+', labelText: 'Brands as freelancer' },
    { numberValue: '1', numberSuffix: '', labelText: 'Science channel (Malayalam)' },
  ],
};

const contactHeading = "Code or camera,\nlet's make it\ntogether.";

export const sectionTextsSeed: New<typeof sectionTexts>[] = [
  {
    view: 'developer',
    sectionName: 'about',
    smallHeading: 'ABOUT THE DEVELOPER',
    mainHeading: 'Developer by profession.\nCurious by nature.',
    paragraphs: [
      "I'm a software developer at RealSoft, where I work across the stack of an ERP product: the screens people use every day, and the SQL underneath that keeps them fast and correct. Outside work I build Node.js projects, and that's where I want to grow.",
      'In the AI era, the language is no longer the limit. I pick up new stacks quickly and use ChatGPT, Claude and Gemini every day, both to ship faster and to build AI features into real products.',
    ],
    extraDetails: { terminalTitle: 'aravind@portfolio: ~ (click a command)' },
  },
  {
    view: 'creator',
    sectionName: 'about',
    smallHeading: 'ABOUT THE CREATOR',
    mainHeading: 'I sing, act, shoot\nand build worlds with AI.',
    paragraphs: [
      "From school and college stages to reels, ads and short films, I've always been making something. Today I blend real footage with AI-generated shots and rich VFX to make videos that feel cinematic.",
      'I also explain science to people, in Malayalam, through my YouTube channel and blog. Astronomy is the part I never stop looking up at.',
    ],
    extraDetails: {
      nowSingingLabel: 'Now singing',
      nowSingingCredits: 'Vocals by Aravind · recorded in BandLab',
      passionsTitle: 'Tap a passion',
    },
  },
  {
    view: 'developer',
    sectionName: 'experience',
    smallHeading: 'EXPERIENCE',
    mainHeading: "Where I've been building",
  },
  {
    view: 'developer',
    sectionName: 'projects',
    smallHeading: 'PROJECTS',
    mainHeading: "Things I've built",
  },
  {
    view: 'creator',
    sectionName: 'experience',
    smallHeading: 'CREATIVE JOURNEY',
    mainHeading: 'From festival stages to brand films',
  },
  {
    view: 'creator',
    sectionName: 'selected_work',
    smallHeading: 'SELECTED WORK',
    mainHeading: 'Made to be watched',
  },
  {
    view: 'developer',
    sectionName: 'skills',
    smallHeading: 'SKILLS',
    mainHeading: 'My dev toolkit, always growing',
  },
  {
    view: 'creator',
    sectionName: 'skills',
    smallHeading: 'CREATIVE TOOLKIT',
    mainHeading: 'Tools behind the films and music',
  },
  {
    view: 'developer',
    sectionName: 'contact',
    smallHeading: 'CONNECT',
    mainHeading: contactHeading,
    extraDetails: { messagePlaceholder: 'Tell me about the role, the stack and your team…' },
  },
  {
    view: 'creator',
    sectionName: 'contact',
    smallHeading: 'CONNECT',
    mainHeading: contactHeading,
    extraDetails: { messagePlaceholder: 'Tell me about the creative role and your team…' },
  },
];

/** Only the `whoami` output is designed (DESIGN.md Q6); the rest are filled in from the admin. */
export const aboutTerminalCommandsSeed: New<typeof aboutTerminalCommands>[] = [
  {
    commandText: 'whoami',
    outputLines: [
      'Aravind — software developer, 2.8 years',
      'Node.js by choice · SQL by experience',
    ],
    isShownFirst: true,
  },
  { commandText: 'cat experience' },
  { commandText: 'ls stack' },
  { commandText: 'ai --tools' },
  { commandText: 'cat goals' },
];

export const creatorLinksSeed: New<typeof creatorLinks>[] = [
  {
    linkType: 'youtube_channel',
    title: '[CHANNEL NAME]',
    subtitle: 'YouTube · science in Malayalam',
  },
  { linkType: 'blog', title: '[BLOG NAME]', subtitle: 'Science blog' },
];

/** Only the "Singing" description is designed (DESIGN.md Q6). */
export const creatorPassionsSeed: New<typeof creatorPassions>[] = [
  {
    passionName: 'Singing',
    description: 'Many songs sung and shared on social media; music is home.',
    isShownFirst: true,
  },
  { passionName: 'Instruments' },
  { passionName: 'Acting' },
  { passionName: 'Filmmaking' },
  { passionName: 'AI + VFX' },
  { passionName: 'Photography' },
  { passionName: 'Drawing' },
  { passionName: 'Science' },
  { passionName: 'Astronomy' },
];

type ExperienceSeed = Omit<New<typeof workExperience>, 'view'> & {
  highlights?: Pick<New<typeof workExperienceHighlights>, 'title' | 'description'>[];
};

export const workExperienceSeed: Record<View, ExperienceSeed[]> = {
  developer: [
    {
      jobTitle: 'Software Developer',
      companyName: 'RealSoft',
      companyNote: 'Formerly Coral Business Solution',
      extraInfo: 'ERP software',
      // Start date is the [START MONTH YEAR] placeholder: entered in the admin.
      isCurrentJob: true,
      isOpenByDefault: true,
      publishStatus: 'live',
      highlights: [
        {
          title: 'Front end',
          description: 'ERP screens and modules in HTML, CSS, JavaScript and jQuery.',
        },
        {
          title: 'SQL functions behind APIs',
          description: "Writing the database functions the application's APIs call.",
        },
        {
          title: 'Complex data work',
          description: 'Heavy queries, reports and business logic in SQL.',
        },
        {
          title: 'Database operations',
          description:
            'Managing DB servers, backups, and querying across two integrated databases.',
        },
      ],
    },
    {
      jobTitle: 'Independent builder',
      companyNote: 'Node.js & AI projects',
      extraInfo: 'Node.js · AI integrations · DevOps',
      isCurrentJob: true,
      publishStatus: 'live',
    },
  ],
  creator: [
    {
      jobTitle: 'Freelance creator for brands',
      badgeText: 'Freelance',
      shortDescription:
        'Advertisements, reels, logo launch videos and product videos for multiple companies, from concept to final edit.',
    },
    {
      jobTitle: 'AI filmmaker & VFX',
      badgeText: 'Now',
      shortDescription:
        'Integrating AI-generated video into real footage to make cinematic films with rich VFX.',
    },
    {
      jobTitle: 'Actor & creator in reels',
      badgeText: 'Social media',
      shortDescription:
        'Acted in and created many short-story reels; edited many videos along the way.',
    },
    {
      jobTitle: 'Singer on social media',
      badgeText: 'Music',
      shortDescription: 'Sang many songs and shared them with my audience online.',
    },
    {
      jobTitle: 'School & college stages',
      badgeText: 'Where it began',
      shortDescription:
        'Singing and acting at school and college festivals throughout my education.',
    },
  ].map((entry) => ({ ...entry, isOpenByDefault: true, publishStatus: 'live' as const })),
};

/** Tabs. Only the first tab of each view has designed intro text (DESIGN.md Q6). */
export const skillGroupsSeed: Record<View, { groupName: string; introText?: string }[]> = {
  developer: [
    {
      groupName: 'Backend',
      introText: 'Where I want to go deepest: APIs and services in JavaScript runtimes.',
    },
    { groupName: 'Frontend' },
    { groupName: 'Databases' },
    { groupName: 'DevOps' },
    { groupName: 'AI tools' },
  ],
  creator: [
    {
      groupName: 'AI video & image',
      introText: 'Generating shots and stills on Higgsfield, then blending them into real footage.',
    },
    { groupName: 'Voice & music' },
    { groupName: 'Editing & VFX' },
    { groupName: 'AI assistants' },
  ],
};

type SkillSeed = Pick<
  New<typeof skills>,
  'skillName' | 'description' | 'scrollingRow' | 'showAsCard' | 'chipColour'
> & { groupName?: string };

/** Listed in moving-row order (DESIGN.md §3.6); cards only where the design shows them. */
export const skillsSeed: Record<View, SkillSeed[]> = {
  developer: [
    { skillName: 'HTML', scrollingRow: 1, groupName: 'Frontend' },
    { skillName: 'CSS', scrollingRow: 1, groupName: 'Frontend' },
    { skillName: 'jQuery', scrollingRow: 1, groupName: 'Frontend' },
    { skillName: 'SQL', scrollingRow: 1, groupName: 'Databases' },
    { skillName: 'PostgreSQL', scrollingRow: 1, groupName: 'Databases' },
    { skillName: 'MongoDB', scrollingRow: 1, groupName: 'Databases' },
    { skillName: 'NoSQL', scrollingRow: 1, groupName: 'Databases' },
    { skillName: 'GitHub Actions', scrollingRow: 1, groupName: 'DevOps' },
    {
      skillName: 'Node.js',
      description: 'My main focus for personal projects and APIs.',
      scrollingRow: 1,
      showAsCard: true,
      groupName: 'Backend',
    },
    {
      skillName: 'Express',
      description: 'Routing, middleware and REST services.',
      scrollingRow: 1,
      showAsCard: true,
      groupName: 'Backend',
    },
    {
      skillName: 'Bun.js',
      description: 'A fast runtime I use for newer projects.',
      scrollingRow: 1,
      showAsCard: true,
      groupName: 'Backend',
    },
    { skillName: 'JavaScript', scrollingRow: 1, groupName: 'Frontend' },
    { skillName: 'REST APIs', scrollingRow: 2, groupName: 'Backend' },
    { skillName: 'Hosting', scrollingRow: 2, groupName: 'DevOps' },
    { skillName: 'ChatGPT', scrollingRow: 2, groupName: 'AI tools' },
    { skillName: 'Claude', scrollingRow: 2, groupName: 'AI tools' },
    { skillName: 'Gemini', scrollingRow: 2, groupName: 'AI tools' },
    { skillName: 'CI/CD', scrollingRow: 2, groupName: 'DevOps' },
    { skillName: 'Deployment', scrollingRow: 2, groupName: 'DevOps' },
    { skillName: 'DB Backups', scrollingRow: 2, groupName: 'Databases' },
  ],
  creator: [
    { skillName: 'Science', scrollingRow: 1 },
    { skillName: 'Singing', scrollingRow: 1 },
    { skillName: 'Acting', scrollingRow: 1 },
    { skillName: 'Reels', scrollingRow: 1 },
    { skillName: 'Short films', scrollingRow: 1 },
    { skillName: 'Ads', scrollingRow: 1 },
    { skillName: 'AI video', scrollingRow: 1 },
    { skillName: 'VFX', scrollingRow: 1 },
    { skillName: 'Photography', scrollingRow: 1, chipColour: 'warm' },
    { skillName: 'Drawing', scrollingRow: 1 },
    { skillName: 'Astronomy', scrollingRow: 1 },
    ...(
      [
        ['Kling', 'Cinematic AI video shots.', 'AI video & image'],
        ['Flow', 'AI filmmaking scenes.', 'AI video & image'],
        ['Magi', 'AI video generation.', 'AI video & image'],
        ['Seedream', 'AI image generation.', 'AI video & image'],
        ['ElevenLabs', undefined, 'Voice & music'],
        ['BandLab', undefined, 'Voice & music'],
        ['CapCut', undefined, 'Editing & VFX'],
        ['GPT', undefined, 'AI assistants'],
        ['Gemini', undefined, 'AI assistants'],
        ['Claude', undefined, 'AI assistants'],
        ['Higgsfield', 'My hub for AI photo and video generation.', 'AI video & image'],
        ['Seedance', 'AI video generation.', 'AI video & image'],
      ] as const
    ).map(([skillName, description, groupName]) => ({
      skillName,
      description,
      groupName,
      scrollingRow: 2,
      chipColour: 'tinted' as const,
      showAsCard: description !== undefined,
    })),
  ],
};

export const creativeWorksSeed: New<typeof creativeWorks>[] = (
  [
    {
      workType: 'ad',
      title: '[BRAND] product video',
      creditsText: 'Freelance · concept, shoot, edit',
      placeholderColourStart: '#141F4D',
      placeholderColourEnd: '#7839E8',
    },
    {
      workType: 'ad',
      title: '[BRAND] logo launch',
      creditsText: 'Freelance · motion & VFX',
      placeholderColourStart: '#121A34',
      placeholderColourEnd: '#4D44DF',
    },
    {
      workType: 'reel',
      title: '[REEL TITLE]',
      creditsText: 'Actor & creator · short story',
      placeholderColourStart: '#1F1948',
      placeholderColourEnd: '#D42777',
    },
    {
      workType: 'short_film',
      title: '[SHORT FILM TITLE]',
      creditsText: 'Writer, actor, editor',
      placeholderColourStart: '#0F1B33',
      placeholderColourEnd: '#397FF1',
    },
    {
      workType: 'ai_film',
      title: '[AI FILM TITLE]',
      creditsText: 'AI shots + real footage + VFX',
      placeholderColourStart: '#472D9B',
      placeholderColourEnd: '#08B1D2',
    },
    {
      workType: 'song',
      title: '[SONG TITLE] — cover',
      creditsText: 'Vocals · BandLab',
      placeholderColourStart: '#2D225E',
      placeholderColourEnd: '#A252EF',
      isNowSinging: true,
    },
  ] satisfies New<typeof creativeWorks>[]
).map((work) => ({ ...work, publishStatus: 'live' as const }));

export const beforeAfterShowcaseSeed: New<typeof beforeAfterShowcase> = {
  smallHeading: 'Drag to compare',
  mainHeading: 'Real footage → cinematic AI + VFX',
  description:
    'I shoot the real scene, generate shots with AI video tools, then composite them into one cinematic film.',
  beforeCaption: '[RAW FOOTAGE]',
  afterCaption: '[AI + VFX FINAL]',
};
