import { useMemo } from 'react';
import { CreatorLinkForm } from '../components/about/CreatorLinkForm';
import { PassionForm } from '../components/about/PassionForm';
import { TerminalCommandForm } from '../components/about/TerminalCommandForm';
import { RowListCard } from '../components/forms/RowListCard';
import { SectionTextForm } from '../components/forms/SectionTextForm';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { useView, ViewTabs } from '../components/forms/ViewTabs';
import { PageHeader } from '../components/layout/PageHeader';
import { useUnsavedChangesGuard } from '../lib/forms';
import type { AboutTerminalCommand, CreatorLink, CreatorPassion } from '../lib/types';
import { useDirtyForms } from '../lib/use-dirty-forms';

const extraFields = {
  developer: [{ key: 'terminalTitle', label: 'Terminal title' }],
  creator: [
    { key: 'nowSingingLabel', label: '“Now singing” label' },
    { key: 'nowSingingCredits', label: '“Now singing” credits' },
    { key: 'passionsTitle', label: 'Passions card title' },
  ],
};

/** About (DESIGN.md §3.3, §4.4): texts per side, the Developer terminal, Creator links and passions. */
export function About() {
  const [view, setView] = useView();
  const { isDirty, report } = useDirtyForms();
  const forms = view === 'developer' ? ['text', 'commands'] : ['text', 'links', 'passions'];
  const blocker = useUnsavedChangesGuard(isDirty(forms));
  const handlers = useMemo(
    () => ({
      text: report('text'),
      commands: report('commands'),
      links: report('links'),
      passions: report('passions'),
    }),
    [report],
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="About" />
      <div className="flex justify-end">
        <ViewTabs view={view} onChange={setView} />
      </div>
      <SectionTextForm
        key={view}
        view={view}
        sectionName="about"
        title={view === 'developer' ? 'Developer about' : 'Creator about'}
        extraFields={extraFields[view]}
        onDirtyChange={handlers.text}
      />
      {view === 'developer' ? (
        <RowListCard<AboutTerminalCommand>
          title="Terminal commands"
          description="Chips under the terminal. Visitors click one to see its output."
          resource="about-terminal-commands"
          addLabel="Add command"
          itemLabel="command"
          max={12}
          itemName={(row) => row.commandText}
          renderForm={(props) => <TerminalCommandForm key={props.row?.id ?? 'new'} {...props} />}
          onDirtyChange={handlers.commands}
        />
      ) : (
        <>
          <RowListCard<CreatorLink>
            title="Channel & blog"
            resource="creator-links"
            addLabel="Add link"
            itemLabel="link"
            max={6}
            itemName={(row) => row.title || 'Untitled link'}
            renderForm={(props) => <CreatorLinkForm key={props.row?.id ?? 'new'} {...props} />}
            onDirtyChange={handlers.links}
          />
          <RowListCard<CreatorPassion>
            title="Passions"
            description="Chips in “Tap a passion”."
            resource="creator-passions"
            addLabel="Add passion"
            itemLabel="passion"
            max={20}
            itemName={(row) => row.passionName}
            renderForm={(props) => <PassionForm key={props.row?.id ?? 'new'} {...props} />}
            onDirtyChange={handlers.passions}
          />
        </>
      )}
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
