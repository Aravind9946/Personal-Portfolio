import { useId, useState } from 'react';
import { useTypewriter } from '../motion/typewriter';

export interface TerminalCommand {
  id: string;
  commandText: string;
  outputLines: string[];
}

interface Props {
  title: string;
  commands: TerminalCommand[];
  firstCommandId?: string;
}

/**
 * About terminal (DESIGN.md §3.3): pick a command chip to "type" it and print its output. The first
 * command shows at once; with reduced motion every command does.
 */
export function Terminal({ title, commands, firstCommandId }: Props) {
  const [selectedId, setSelectedId] = useState(firstCommandId ?? commands[0]?.id);
  const [picked, setPicked] = useState(false);
  const selected = commands.find((command) => command.id === selectedId) ?? commands[0];
  const outputId = useId();
  const { typed, done } = useTypewriter(selected?.commandText ?? '', picked);
  if (!selected) return null;
  const choose = (id: string) => {
    setPicked(true);
    setSelectedId(id);
  };
  const cursor = (
    <span
      aria-hidden="true"
      className="inline-block h-[1.1em] w-[0.6em] translate-y-[0.2em] bg-text"
      data-cursor
    />
  );
  const tapTitle = title.replace(/\bclick\b/, 'tap');

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-md">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span aria-hidden="true" className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-term-red" />
          <span className="size-2.5 rounded-full bg-term-yellow" />
          <span className="size-2.5 rounded-full bg-term-green" />
        </span>
        <p className="truncate t-small text-subtle">
          <span className="max-md:hidden">{title}</span>
          <span className="md:hidden">{tapTitle}</span>
        </p>
      </div>
      <div
        id={outputId}
        aria-live="polite"
        className="min-h-40 px-5 py-4 t-mono text-muted"
        data-terminal-output
      >
        <p>
          <span className="text-term-prompt">➜</span> <span className="text-accent-text">~</span>{' '}
          <span className="text-text">{typed}</span>
          {!done && cursor}
        </p>
        {done && (
          <>
            {selected.outputLines.map((line, index) => (
              <p key={index}>{line}</p>
            ))}
            <p aria-hidden="true">
              <span className="text-term-prompt">➜</span>{' '}
              <span className="text-accent-text">~</span> {cursor}
            </p>
          </>
        )}
      </div>
      <div
        role="radiogroup"
        aria-label="Terminal commands"
        aria-controls={outputId}
        className="flex gap-2 border-t border-border px-4 py-3 max-md:overflow-x-auto max-md:[scrollbar-width:none] md:flex-wrap"
      >
        {commands.map((command) => {
          const checked = command.id === selected.id;
          return (
            <button
              key={command.id}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => choose(command.id)}
              onKeyDown={(event) => {
                const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
                if (!step) return;
                event.preventDefault();
                const index = commands.findIndex((c) => c.id === selected.id);
                const next = commands[(index + step + commands.length) % commands.length]!;
                choose(next.id);
                const group = event.currentTarget.parentElement;
                group?.querySelectorAll('button')[commands.indexOf(next)]?.focus();
              }}
              className="shrink-0 rounded-sm border border-border bg-surface-2 px-3 py-1.5 font-mono text-[13px] text-muted transition-colors hover:text-text aria-checked:border-accent-border aria-checked:bg-selected aria-checked:text-text"
            >
              {command.commandText}
            </button>
          );
        })}
      </div>
    </div>
  );
}
