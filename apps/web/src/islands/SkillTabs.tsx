import type { PublicViewContent } from '@portfolio/shared';
import { useId, useRef, useState } from 'react';
import { chipColourClass, tileClass } from '../lib/ui';

type SkillGroup = PublicViewContent['skills']['skillGroups'][number];

interface Props {
  groups: SkillGroup[];
  label: string;
  /** Desktop card columns: 3 (Developer) or 4 (Creator: "4 + 2 wide", DESIGN.md §2). */
  columns?: 3 | 4;
}

/**
 * Skills panel (DESIGN.md §3.6): one tab per group (ARIA tabs: arrows, Home, End). Skills marked
 * "show as card" get a card with their description; the rest of the group shows as chips.
 */
export function SkillTabs({ groups, label, columns = 3 }: Props) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const group = groups[selectedIndex];
  if (!group) return null;
  const cards = group.skills.filter((skill) => skill.showAsCard);
  const chips = group.skills.filter((skill) => !skill.showAsCard);

  const select = (index: number) => {
    const next = (index + groups.length) % groups.length;
    setSelectedIndex(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="md:rounded-lg md:border md:border-border md:bg-surface md:p-6 md:shadow-md">
      <div
        role="tablist"
        aria-label={label}
        className="-mx-(--gutter) flex gap-2 overflow-x-auto px-(--gutter) pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
      >
        {groups.map((item, index) => {
          const selected = index === selectedIndex;
          return (
            <button
              key={item.id}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${index}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setSelectedIndex(index)}
              onKeyDown={(event) => {
                const moves: Record<string, number> = {
                  ArrowRight: index + 1,
                  ArrowLeft: index - 1,
                  Home: 0,
                  End: groups.length - 1,
                };
                const target = moves[event.key];
                if (target === undefined) return;
                event.preventDefault();
                select(target);
              }}
              className="h-10 shrink-0 rounded-full border border-border px-4 t-nav text-muted transition-colors hover:text-text aria-selected:border-transparent aria-selected:bg-pill aria-selected:text-pill-fg"
            >
              {item.groupName}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${selectedIndex}`}
        tabIndex={0}
        className="mt-6 rounded-sm"
      >
        {group.introText && <p className="t-body-sm text-muted">{group.introText}</p>}
        {cards.length > 0 && (
          <ul
            className={`mt-5 grid grid-cols-2 gap-3 md:gap-4 ${columns === 4 ? 'lg:grid-cols-4' : 'md:grid-cols-3'}`}
          >
            {cards.map((skill, index) => (
              <li
                key={skill.id}
                className={`${tileClass} ${columns === 4 && cards.length % 4 === 2 && index >= cards.length - 2 ? 'lg:col-span-2' : ''}`}
              >
                <h3 className="t-h4 text-text">{skill.skillName}</h3>
                {skill.description && (
                  <p className="mt-1 t-body-sm text-muted">{skill.description}</p>
                )}
              </li>
            ))}
          </ul>
        )}
        {chips.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {chips.map((skill) => (
              <li
                key={skill.id}
                className={`rounded-full border px-4 py-2 t-chip ${chipColourClass[skill.chipColour]}`}
              >
                {skill.skillName}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
