import { useMemo } from 'react';
import { Link } from 'react-router';
import { CreativeWorkForm } from '../components/creative/CreativeWorkForm';
import { ShowcaseForm } from '../components/creative/ShowcaseForm';
import { workTypeLabels } from '../components/creative/work-types';
import { RowListCard } from '../components/forms/RowListCard';
import { SectionTextForm } from '../components/forms/SectionTextForm';
import { StatusText } from '../components/forms/StatusSelect';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { PageHeader } from '../components/layout/PageHeader';
import { buttonClasses } from '../components/ui';
import { useUnsavedChangesGuard } from '../lib/forms';
import type { CreativeWork } from '../lib/types';
import { useDirtyForms } from '../lib/use-dirty-forms';

/** Creative & media (DESIGN.md §3.5, §4.4): the Creator gallery, "Now singing", before / after. */
export function CreativeMedia() {
  const { anyDirty, report } = useDirtyForms();
  const blocker = useUnsavedChangesGuard(anyDirty);
  const handlers = useMemo(
    () => ({ text: report('text'), works: report('works'), showcase: report('showcase') }),
    [report],
  );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Creative & media"
        actions={
          <Link to="/media-library" className={buttonClasses({ variant: 'secondary' })}>
            Media library
          </Link>
        }
      />
      <SectionTextForm
        view="creator"
        sectionName="selected_work"
        title="Selected work section"
        onDirtyChange={handlers.text}
      />
      <RowListCard<CreativeWork>
        title="Works"
        description="Cards in “Made to be watched”. A song can also play in “Now singing” (one at a time)."
        resource="creative-works"
        addLabel="Add work"
        itemLabel="work"
        max={100}
        emptyText="No works yet."
        itemName={(row) => row.title}
        summary={(row) => (
          <p className="flex flex-wrap items-center gap-x-3 t-body-sm text-text">
            <span className="rounded-xs bg-accent-tint px-1.5 py-0.5 t-small leading-none text-accent-text">
              {workTypeLabels[row.workType]}
            </span>
            <span className="truncate">{row.title}</span>
            <span className="t-small">
              <StatusText status={row.publishStatus} />
            </span>
            {row.isNowSinging && <span className="t-small text-muted">♪ Now singing</span>}
          </p>
        )}
        renderForm={(props) => <CreativeWorkForm key={props.row?.id ?? 'new'} {...props} />}
        onDirtyChange={handlers.works}
      />
      <ShowcaseForm onDirtyChange={handlers.showcase} />
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
