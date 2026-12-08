import { RowListCard } from '../components/forms/RowListCard';
import { StatusText } from '../components/forms/StatusSelect';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { PageHeader } from '../components/layout/PageHeader';
import { ProjectForm } from '../components/projects/ProjectForm';
import { useUnsavedChangesGuard } from '../lib/forms';
import type { DevProject } from '../lib/types';
import { useDirtyForms } from '../lib/use-dirty-forms';

/** Projects (DESIGN.md §4.4): developer projects. The public section is still to be designed. */
export function Projects() {
  const { anyDirty, report } = useDirtyForms();
  const blocker = useUnsavedChangesGuard(anyDirty);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Projects" />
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
