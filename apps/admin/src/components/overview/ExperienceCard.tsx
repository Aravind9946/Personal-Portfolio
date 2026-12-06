import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { Link } from 'react-router';
import { formatCompany, formatPeriod } from '../../lib/format';
import { queries } from '../../lib/queries/content';
import { buttonClasses, Card } from '../ui';

/** Experience (DESIGN.md §4.3): the Developer jobs as a table; editing is on the Experience page. */
export function ExperienceCard() {
  const { data: jobs = [] } = useQuery(queries.workExperience('developer'));
  return (
    <Card>
      <div className="flex items-center justify-between gap-4">
        <h2 className="t-card-title text-text">Experience</h2>
        <Link to="/experience" className={buttonClasses({ variant: 'secondary' })}>
          <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
          Add entry
        </Link>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left">
          <thead>
            <tr className="border-b border-border t-eyebrow text-subtle">
              <th scope="col" className="py-3 pr-4 font-medium">
                Role
              </th>
              <th scope="col" className="py-3 pr-4 font-medium">
                Company
              </th>
              <th scope="col" className="py-3 pr-4 font-medium">
                Period
              </th>
              <th scope="col" className="py-3 font-medium">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr
                key={job.id}
                className="border-b border-border last:border-b-0 hover:bg-surface-2/40"
              >
                <td className="py-3 pr-4 t-body-sm text-text">{job.jobTitle}</td>
                <td className="py-3 pr-4 t-body-sm text-muted">{formatCompany(job)}</td>
                <td className="py-3 pr-4 t-body-sm text-muted">{formatPeriod(job)}</td>
                <td className="py-3 t-small">
                  {job.publishStatus === 'live' ? (
                    <span className="text-success">● Live</span>
                  ) : (
                    <span className="text-subtle">○ Draft</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
