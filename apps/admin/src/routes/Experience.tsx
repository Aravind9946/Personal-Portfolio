import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { SectionTextForm } from '../components/forms/SectionTextForm';
import { SortableList } from '../components/forms/SortableList';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { useUnsavedChangesGuard } from '../lib/forms';
import { useView, ViewTabs } from '../components/forms/ViewTabs';
import { PageHeader } from '../components/layout/PageHeader';
import { buttonClasses, Card, useToast } from '../components/ui';
import { apiFetch } from '../lib/api';
import { formatCompany, formatPeriod } from '../lib/format';
import { json, queries } from '../lib/queries/content';
import type { WorkExperience } from '../lib/types';

/** Experience (DESIGN.md §4.4): entries per side, drag to reorder, click to edit. */
export function Experience() {
  const [view, setView] = useView();
  const queryClient = useQueryClient();
  const toast = useToast();
  const query = queries.workExperience(view);
  const { data: jobs = [], isPending } = useQuery(query);
  const [textDirty, setTextDirty] = useState(false);
  const blocker = useUnsavedChangesGuard(textDirty);

  const reorder = async (next: WorkExperience[]) => {
    const before = jobs;
    queryClient.setQueryData(query.queryKey, next);
    try {
      await apiFetch(
        '/api/admin/work-experience/reorder',
        json('PUT', { ids: next.map((job) => job.id) }),
      );
    } catch {
      queryClient.setQueryData(query.queryKey, before);
      toast.error("The new order couldn't be saved. Try again.");
    }
  };

  const newEntry = view === 'developer' ? '/experience/new' : '/experience/new?view=creator';

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Experience"
        actions={
          <Link to={newEntry} className={buttonClasses({ variant: 'secondary' })}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
            Add entry
          </Link>
        }
      />
      <div className="flex justify-end">
        <ViewTabs view={view} onChange={setView} />
      </div>
      <SectionTextForm
        key={view}
        view={view}
        sectionName="experience"
        title={view === 'developer' ? 'Experience section' : 'Creative journey section'}
        onDirtyChange={setTextDirty}
      />
      <UnsavedChangesDialog blocker={blocker} />
      <Card>
        <h2 className="t-card-title text-text">
          {view === 'developer' ? 'Experience' : 'Creative journey'}
        </h2>
        <p className="mt-1 t-small text-muted">Drag to change the order on the site.</p>
        <div className="mt-4">
          {!isPending && jobs.length === 0 ? (
            <p className="t-body-sm text-muted">No entries yet.</p>
          ) : (
            <SortableList
              items={jobs}
              label="Entries"
              itemName={(job) => job.jobTitle}
              onReorder={(next) => void reorder(next)}
            >
              {(job) => (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <Link
                      to={`/experience/${job.id}`}
                      className="t-body-sm font-medium text-text hover:text-accent"
                    >
                      {job.jobTitle}
                    </Link>
                    <p className="t-small text-muted">
                      {[formatCompany(job), formatPeriod(job)]
                        .filter((part) => part && part !== '—')
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="t-small">
                    {job.publishStatus === 'live' ? (
                      <span className="text-success">● Live</span>
                    ) : (
                      <span className="text-subtle">○ Draft</span>
                    )}
                  </span>
                </div>
              )}
            </SortableList>
          )}
        </div>
      </Card>
    </div>
  );
}
