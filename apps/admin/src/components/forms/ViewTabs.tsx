import type { View } from '@portfolio/shared';
import { useSearchParams } from 'react-router';
import { SegmentedControl } from '../ui';

const views = [
  { value: 'developer', label: '</> Developer' },
  { value: 'creator', label: '✦ Creator' },
] as const;

/** Which side of the site the page edits; kept in the URL (`?view=creator`). */
export function useView(): [View, (view: View) => void] {
  const [params, setParams] = useSearchParams();
  const view: View = params.get('view') === 'creator' ? 'creator' : 'developer';
  return [view, (next) => setParams(next === 'developer' ? {} : { view: next }, { replace: true })];
}

export function ViewTabs({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  return (
    <SegmentedControl label="Side of the site" options={views} value={view} onChange={onChange} />
  );
}
