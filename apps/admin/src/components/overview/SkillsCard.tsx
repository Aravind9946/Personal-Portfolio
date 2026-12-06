import { skillInputSchema } from '@portfolio/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useId, useState } from 'react';
import { ApiError, apiFetch, fallbackErrorMessage } from '../../lib/api';
import { json, queries } from '../../lib/queries/content';
import { overviewQuery } from '../../lib/queries/overview';
import type { Skill } from '../../lib/types';
import { Button, Card, Input, Tag, useToast } from '../ui';

const developerSkills = queries.skills('developer');

/**
 * Skills (DESIGN.md §4.3): the Developer skills as removable tags. A new skill goes into the first
 * scrolling row (decision M11); groups and cards are set on the Skills page.
 */
export function SkillsCard() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const inputId = useId();
  const { data: skills = [] } = useQuery(developerSkills);
  const [name, setName] = useState('');
  const [error, setError] = useState<string>();

  const refreshCounts = () => queryClient.invalidateQueries({ queryKey: overviewQuery.queryKey });

  const add = useMutation({
    mutationFn: (skillName: string) =>
      apiFetch<Skill>(
        '/api/admin/skills',
        json('POST', { view: 'developer', skillName, scrollingRow: 1 }),
      ),
    onSuccess: (skill) => {
      queryClient.setQueryData(developerSkills.queryKey, (all = []) => [...all, skill]);
      setName('');
      void refreshCounts();
    },
    onError: (cause) => setError(cause instanceof ApiError ? cause.message : fallbackErrorMessage),
  });

  // Removing is optimistic: the tag disappears at once and comes back if the API refuses.
  const remove = useMutation({
    mutationFn: (skill: Skill) => apiFetch<void>(`/api/admin/skills/${skill.id}`, json('DELETE')),
    onMutate: async (skill) => {
      await queryClient.cancelQueries({ queryKey: developerSkills.queryKey });
      const before = queryClient.getQueryData(developerSkills.queryKey);
      queryClient.setQueryData(developerSkills.queryKey, (all = []) =>
        all.filter((item) => item.id !== skill.id),
      );
      return { before };
    },
    onError: (cause, _skill, context) => {
      queryClient.setQueryData(developerSkills.queryKey, context?.before);
      toast.error(cause instanceof ApiError ? cause.message : fallbackErrorMessage);
    },
    onSettled: () => void refreshCounts(),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = skillInputSchema.shape.skillName.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    setError(undefined);
    add.mutate(parsed.data);
  };

  return (
    <Card className="flex flex-col gap-4">
      <h2 className="t-card-title text-text">Skills</h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-2">
        <div className="flex gap-2">
          <label htmlFor={inputId} className="sr-only">
            Add a skill
          </label>
          <Input
            id={inputId}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Add a skill, e.g. Docker"
            invalid={Boolean(error)}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className="h-10"
          />
          <Button type="submit" variant="primary" loading={add.isPending}>
            Add
          </Button>
        </div>
        {error && (
          <p id={`${inputId}-error`} className="t-small text-danger">
            {error}
          </p>
        )}
      </form>
      <ul aria-label="Developer skills" className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <li key={skill.id}>
            <Tag onRemove={() => remove.mutate(skill)}>{skill.skillName}</Tag>
          </li>
        ))}
      </ul>
    </Card>
  );
}
