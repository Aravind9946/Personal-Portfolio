import { useSuspenseQuery } from '@tanstack/react-query';
import { PageHeader } from '../components/layout/PageHeader';
import { timeOfDayGreeting } from '../lib/greeting';
import { sessionQuery } from '../lib/queries/session';

/** Overview (DESIGN.md §4.3). The cards arrive in milestone 11. */
export function Overview() {
  const { data: admin } = useSuspenseQuery(sessionQuery);
  return (
    <PageHeader
      title="Overview"
      subtitle={`${timeOfDayGreeting()}, ${admin?.name ?? ''}. Everything here updates your public site.`}
    />
  );
}
