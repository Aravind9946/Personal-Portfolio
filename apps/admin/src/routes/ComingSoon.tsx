import { PageHeader } from '../components/layout/PageHeader';

/** Placeholder for screens built in later milestones (docs/PLAN.md §15). */
export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <p className="mt-10 t-body-sm text-subtle">This screen is built in a later milestone.</p>
    </>
  );
}
