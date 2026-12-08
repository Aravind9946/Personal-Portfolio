import { RowListCard } from '../components/forms/RowListCard';
import { SectionTextForm } from '../components/forms/SectionTextForm';
import { StatusText } from '../components/forms/StatusSelect';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { PageHeader } from '../components/layout/PageHeader';
import { ProjectForm } from '../components/projects/ProjectForm';
import { useUnsavedChangesGuard } from '../lib/forms';
import type { DevProject } from '../lib/types';
import { useDirtyForms } from '../lib/use-dirty-forms';

/** Projects (DESIGN.md §4.4): the Developer side's Projects section and its cards. */
export function Projects() {
  const { anyDirty, report } = useDirtyForms();
  const blocker = useUnsavedChangesGuard(anyDirty);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Projects" />
      <SectionTextForm
        view="developer"
        sectionName="projects"
        title="Projects section"
        onDirtyChange={report('text')}
      />
      <RowListCard<DevProject>
        title="Developer projects"
        resource="dev-projects"
        addLabel="Add project"
        itemLabel="project"
        max={100}
        emptyText="No projects yet."
        itemName={(row) => row.projectTitle}
        summary={(row) => (
          <p className="flex flex-wrap items-center gap-x-3 t-body-sm text-text">
            <span className="truncate">{row.projectTitle}</span>
            <span className="t-small">
              <StatusText status={row.publishStatus} />
            </span>
            {row.isFeatured && <span className="t-small text-muted">Featured</span>}
          </p>
        )}
        renderForm={(props) => <ProjectForm key={props.row?.id ?? 'new'} {...props} />}
        onDirtyChange={report('projects')}
      />
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
