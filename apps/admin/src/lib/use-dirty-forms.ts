import { useCallback, useState } from 'react';

/** Collects "has unsaved changes" from several forms on one page. */
export function useDirtyForms() {
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const report = useCallback(
    (name: string) => (value: boolean) =>
      setDirty((all) => (all[name] === value ? all : { ...all, [name]: value })),
    [],
  );
  /** Any form dirty; pass `names` to count only the forms still on the page. */
  const isDirty = useCallback(
    (names?: string[]) => (names ?? Object.keys(dirty)).some((name) => dirty[name]),
    [dirty],
  );
  return { anyDirty: isDirty(), isDirty, report };
}
