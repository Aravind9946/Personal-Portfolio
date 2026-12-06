import {
  aboutTerminalCommandInputSchema,
  beforeAfterShowcaseInputSchema,
  creativeWorkInputSchema,
  creatorLinkInputSchema,
  creatorPassionInputSchema,
  devProjectInputSchema,
  myProfileInputSchema,
  skillGroupInputSchema,
  skillInputSchema,
  websiteSettingsInputSchema,
} from '@portfolio/shared';
import { type Response, Router } from 'express';
import type { z } from 'zod';
import type { Auth } from '../../auth';
import type { Database } from '../../db/client';
import * as t from '../../db/schema';
import { type AdminLocals, requireAdmin } from '../../middleware/require-admin';
import type { MediaOptions } from '../uploaded-files/service';
import { uploadedFilesRouter } from '../uploaded-files/router';
import { contactFormMessagesRouter } from '../contact-form-messages/router';
import { heroSectionRouter } from '../hero-section/router';
import { orderedListRouter } from '../ordered-list/router';
import type { OrderedListResource } from '../ordered-list/service';
import { getOverview } from '../overview/service';
import type { DeployHook } from '../publish/deploy-hook';
import { publishRouter } from '../publish/router';
import { sectionTextsRouter } from '../section-texts/router';
import { singleRowRouter } from '../single-row/router';
import { socialMediaLinksRouter } from '../social-media-links/router';
import { workExperienceRouter } from '../work-experience/router';

/**
 * Everything under `/api/admin` (docs/PLAN.md §5). `requireAdmin` runs first for every route,
 * so nothing here is reachable without a signed-in admin.
 */
export function adminRouter(
  db: Database,
  auth: Auth,
  media: MediaOptions,
  deployHook?: DeployHook,
): Router {
  const router = Router();
  router.use(requireAdmin(auth));

  router.get('/me', (_req, res: Response<unknown, AdminLocals>) => {
    res.json({ admin: res.locals.admin });
  });
  router.get('/overview', async (_req, res) => {
    res.json(await getOverview(db));
  });

  // One-row tables
  router.use(
    '/website-settings',
    singleRowRouter(db, t.websiteSettings, websiteSettingsInputSchema),
  );
  router.use('/my-profile', singleRowRouter(db, t.myProfile, myProfileInputSchema));
  router.use(
    '/before-after-showcase',
    singleRowRouter(db, t.beforeAfterShowcase, beforeAfterShowcaseInputSchema),
  );

  // Per view
  router.use('/hero-section', heroSectionRouter(db));
  router.use('/section-texts', sectionTextsRouter(db));

  // Lists
  router.use('/social-media-links', socialMediaLinksRouter(db));
  router.use('/work-experience', workExperienceRouter(db));
  /** Standard list routes; PATCH accepts any subset of the create fields. */
  const list = (path: string, resource: OrderedListResource, create: z.ZodObject) =>
    router.use(path, orderedListRouter(db, resource, { create, update: create.partial() }));

  list(
    '/about-terminal-commands',
    { table: t.aboutTerminalCommands, label: 'Command', exclusiveFlag: 'isShownFirst' },
    aboutTerminalCommandInputSchema,
  );
  list('/creator-links', { table: t.creatorLinks, label: 'Link' }, creatorLinkInputSchema);
  list(
    '/creator-passions',
    { table: t.creatorPassions, label: 'Passion', exclusiveFlag: 'isShownFirst' },
    creatorPassionInputSchema,
  );
  list('/skill-groups', { table: t.skillGroups, label: 'Skill group' }, skillGroupInputSchema);
  list('/skills', { table: t.skills, label: 'Skill' }, skillInputSchema);
  list('/dev-projects', { table: t.devProjects, label: 'Project' }, devProjectInputSchema);
  list(
    '/creative-works',
    { table: t.creativeWorks, label: 'Work', exclusiveFlag: 'isNowSinging' },
    creativeWorkInputSchema,
  );

  // Media library
  router.use('/uploaded-files', uploadedFilesRouter(db, media));

  // Publish changes (rebuilds the public site)
  router.use('/publish', publishRouter(db, deployHook));

  // Messages from the Contact form
  router.use('/contact-form-messages', contactFormMessagesRouter(db));

  return router;
}
