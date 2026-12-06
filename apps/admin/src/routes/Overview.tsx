import { useSuspenseQuery } from '@tanstack/react-query';
import { PageHeader } from '../components/layout/PageHeader';
import { ExperienceCard } from '../components/overview/ExperienceCard';
import { MediaLibraryCard } from '../components/overview/MediaLibraryCard';
import { ProfileHeroCard } from '../components/overview/ProfileHeroCard';
import { PublishButton } from '../components/overview/PublishButton';
import { SkillsCard } from '../components/overview/SkillsCard';
import { StatCards } from '../components/overview/StatCards';
import { timeOfDayGreeting } from '../lib/greeting';
import { sessionQuery } from '../lib/queries/session';

/** Overview (DESIGN.md §4.3). */
export function Overview() {
  const { data: admin } = useSuspenseQuery(sessionQuery);
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Overview"
        subtitle={`${timeOfDayGreeting()}, ${admin?.name ?? ''}. Everything here updates your public site.`}
        actions={<PublishButton />}
      />
      <StatCards />
      <div className="grid gap-4 lg:grid-cols-2">
        <ProfileHeroCard />
        <SkillsCard />
      </div>
      <MediaLibraryCard />
      <ExperienceCard />
    </div>
  );
}
