import { useMemo } from 'react';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { PageHeader } from '../components/layout/PageHeader';
import { ChangePasswordForm } from '../components/settings/ChangePasswordForm';
import { SectionVisibilityForm } from '../components/settings/SectionVisibilityForm';
import { SessionsCard } from '../components/settings/SessionsCard';
import { SiteSettingsForm } from '../components/settings/SiteSettingsForm';
import { useUnsavedChangesGuard } from '../lib/forms';
import { useDirtyForms } from '../lib/use-dirty-forms';

/** Settings (DESIGN.md §4.4): site, sections, password, sessions. */
export function Settings() {
  const { anyDirty, report } = useDirtyForms();
  const blocker = useUnsavedChangesGuard(anyDirty);
  const handlers = useMemo(
    () => ({ site: report('site'), sections: report('sections'), password: report('password') }),
    [report],
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Settings" />
      <SiteSettingsForm onDirtyChange={handlers.site} />
      <SectionVisibilityForm onDirtyChange={handlers.sections} />
      <ChangePasswordForm onDirtyChange={handlers.password} />
      <SessionsCard />
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
