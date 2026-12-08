import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { RowListCard } from '../components/forms/RowListCard';
import { SectionTextForm } from '../components/forms/SectionTextForm';
import { UnsavedChangesDialog } from '../components/forms/UnsavedChangesDialog';
import { useView, ViewTabs } from '../components/forms/ViewTabs';
import { PageHeader } from '../components/layout/PageHeader';
import { SkillForm } from '../components/skills/SkillForm';
import { SkillGroupForm } from '../components/skills/SkillGroupForm';
import { useUnsavedChangesGuard } from '../lib/forms';
import { queries } from '../lib/queries/content';
import type { Skill, SkillGroup } from '../lib/types';
import { useDirtyForms } from '../lib/use-dirty-forms';

/** Skills (DESIGN.md §3.6, §4.4): section texts, group tabs and skills, per side. */
export function Skills() {
  const [view, setView] = useView();
  const { anyDirty, report } = useDirtyForms();
  const blocker = useUnsavedChangesGuard(anyDirty);
  const handlers = useMemo(
    () => ({ text: report('text'), groups: report('groups'), skills: report('skills') }),
    [report],
  );
  const { data: groups = [] } = useQuery(queries.list<SkillGroup>('skill-groups', view));
  const groupName = (id: string | null | undefined) =>
    groups.find((group) => group.id === id)?.groupName;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Skills" />
      <div className="flex justify-end">
        <ViewTabs view={view} onChange={setView} />
      </div>
      <div key={view} className="flex flex-col gap-4">
        <SectionTextForm
          view={view}
          sectionName="skills"
          title={view === 'developer' ? 'Skills section' : 'Creative toolkit section'}
          onDirtyChange={handlers.text}
        />
        <RowListCard<SkillGroup>
          title="Groups"
          description="The tabs of the skills panel."
          resource="skill-groups"
          view={view}
          addLabel="Add group"
          itemLabel="group"
          max={12}
          itemName={(row) => row.groupName}
          renderForm={(props) => <SkillGroupForm key={props.row?.id ?? 'new'} {...props} />}
          onDirtyChange={handlers.groups}
        />
        <RowListCard<Skill>
          title="Skills"
          description="Chips in the moving rows, and cards under the group tabs."
          resource="skills"
          view={view}
          addLabel="Add skill"
          itemLabel="skill"
          max={200}
          itemName={(row) => row.skillName}
          summary={(row) => (
            <p className="truncate t-body-sm text-text">
              {row.skillName}
              <span className="text-muted">
                {[
                  groupName(row.skillGroupId),
                  row.scrollingRow ? `Row ${row.scrollingRow}` : null,
                  row.showAsCard ? 'Card' : null,
                ]
                  .filter(Boolean)
                  .map((part) => ` · ${part}`)
                  .join('')}
              </span>
            </p>
          )}
          renderForm={(props) => <SkillForm key={props.row?.id ?? 'new'} {...props} />}
          onDirtyChange={handlers.skills}
        />
      </div>
      <UnsavedChangesDialog blocker={blocker} />
    </div>
  );
}
