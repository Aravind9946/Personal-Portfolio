import { useMemo } from 'react';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { useView, ViewTabs } from '../components/forms/ViewTabs';
import { PageHeader } from '../components/layout/PageHeader';
import { ContactBadgeForm } from '../components/profile/ContactBadgeForm';
import { HeroForm } from '../components/profile/HeroForm';
import { ProfileForm } from '../components/profile/ProfileForm';
import { SocialLinksForm } from '../components/profile/SocialLinksForm';
import { useUnsavedChangesGuard } from '../lib/forms';
import { useDirtyForms } from '../lib/use-dirty-forms';

/** Profile & hero (DESIGN.md §4.4). Each card saves on its own. */
export function ProfileHero() {
  const [view, setView] = useView();
  const { anyDirty, report } = useDirtyForms();
  const blocker = useUnsavedChangesGuard(anyDirty);
  const handlers = useMemo(
    () => ({
      profile: report('profile'),
      hero: report('hero'),
      contact: report('contact'),
      social: report('social'),
    }),
    [report],
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Profile & hero" />
      <ProfileForm onDirtyChange={handlers.profile} />
      <div className="flex items-center justify-between gap-4 pt-2">
        <h2 className="t-eyebrow text-subtle">Hero</h2>
        <ViewTabs view={view} onChange={setView} />
      </div>
      <HeroForm key={view} view={view} onDirtyChange={handlers.hero} />
      <ContactBadgeForm onDirtyChange={handlers.contact} />
      <SocialLinksForm onDirtyChange={handlers.social} />
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
