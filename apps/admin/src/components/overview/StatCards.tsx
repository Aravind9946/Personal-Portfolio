import { useQuery } from '@tanstack/react-query';
import { formatPublishedAt } from '../../lib/format';
import { overviewQuery } from '../../lib/queries/overview';

/** Four stat cards (DESIGN.md §4.3). */
export function StatCards() {
  const { data } = useQuery(overviewQuery);
  const stats = [
    { label: 'Skills listed', value: data?.numberOfSkills },
    { label: 'Media items', value: data?.numberOfFiles },
    { label: 'New messages', value: data?.newMessages },
    { label: 'Last published', value: data && formatPublishedAt(data.lastPublishedAt) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-lg border border-border bg-surface p-5 shadow-sm">
          <dt className="t-small text-muted">{stat.label}</dt>
          <dd className="mt-2 font-display text-[1.75rem] leading-tight font-semibold text-text">
            {stat.value ?? <span className="text-subtle">–</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
