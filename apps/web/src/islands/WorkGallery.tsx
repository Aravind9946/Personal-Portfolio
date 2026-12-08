import { type ReactNode, useEffect, useRef, useState } from 'react';
import { useFlip } from '../motion/use-flip';
import { type GalleryItem, workFilters, workTypeLabels } from '../lib/media';
import { liftClass } from '../lib/ui';

interface Props {
  items: GalleryItem[];
  /** The section heading; the filter sits beside it on desktop, below it on phones. */
  children?: ReactNode;
}

type Filter = 'All' | (typeof workFilters)[number]['label'];

/**
 * Selected work (DESIGN.md §3.5): filter, cards, lightbox. Uploaded videos and YouTube play in the
 * lightbox (YouTube through youtube-nocookie.com, loaded only after a click); other links open in a
 * new tab (agreed for design question 10). The FLIP re-layout comes with the animations (M19).
 */
export function WorkGallery({ items, children }: Props) {
  const [filter, setFilter] = useState<Filter>('All');
  const [open, setOpen] = useState<GalleryItem | null>(null);
  const grid = useRef<HTMLUListElement>(null);
  const flip = useFlip(grid, filter);
  const filters: Filter[] = [
    'All',
    ...workFilters
      .filter((f) => items.some((item) => (f.types as readonly string[]).includes(item.workType)))
      .map((f) => f.label),
  ];
  const shown =
    filter === 'All'
      ? items
      : items.filter((item) =>
          (workFilters.find((f) => f.label === filter)?.types as readonly string[]).includes(
            item.workType,
          ),
        );

  return (
    <div>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        {children}
        {filters.length > 2 && (
          <div
            role="radiogroup"
            aria-label="Filter work"
            className="flex shrink-0 gap-1 overflow-x-auto [scrollbar-width:none] max-md:-mx-(--gutter) max-md:px-(--gutter) md:inline-flex md:rounded-full md:border md:border-border md:bg-surface md:p-1"
          >
            {filters.map((label) => (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={filter === label}
                onClick={() => {
                  if (label === filter) return;
                  flip.capture();
                  setFilter(label);
                }}
                className="h-9 shrink-0 rounded-full border border-border px-4 t-nav text-muted transition-colors hover:text-text aria-checked:border-transparent aria-checked:bg-pill aria-checked:text-pill-fg md:border-transparent"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </div>

      <ul
        ref={grid}
        className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] md:mt-10 max-md:-mx-(--gutter) max-md:px-(--gutter) md:grid md:grid-cols-2 md:overflow-visible md:pb-0 lg:grid-cols-3"
        aria-label="Selected work"
      >
        {shown.map((item) => (
          <li
            key={item.id}
            data-flip-id={item.id}
            className="w-[80%] shrink-0 snap-start md:w-auto"
          >
            <WorkCard item={item} onOpen={() => setOpen(item)} />
          </li>
        ))}
      </ul>
      {shown.length > 1 && <p className="mt-3 t-small text-subtle md:hidden">Swipe for more →</p>}

      {open && <Lightbox item={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function WorkCard({ item, onOpen }: { item: GalleryItem; onOpen: () => void }) {
  const { playback } = item;
  const [from, to] = item.colours;
  const media = (
    <div
      className="relative aspect-[16/10] overflow-hidden bg-surface-2"
      style={
        !item.thumbnail && from && to
          ? { backgroundImage: `linear-gradient(135deg, ${from}, ${to})` }
          : undefined
      }
    >
      {item.thumbnail && (
        <img
          src={item.thumbnail.url}
          alt={item.thumbnail.alt}
          loading="lazy"
          className="size-full object-cover"
        />
      )}
      <span className="absolute top-3 left-3 rounded-xs bg-black/45 px-2 py-1 t-small font-medium text-white backdrop-blur-sm">
        {workTypeLabels[item.workType]}
      </span>
      {playback.kind !== 'none' && (
        <span
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 grid size-14 -translate-1/2 place-items-center rounded-full bg-white text-black shadow-lg transition-transform group-hover:scale-105"
        >
          <svg viewBox="0 0 24 24" className="ml-0.5 size-5" fill="currentColor">
            <path d="M7 4.5v15l13-7.5z" />
          </svg>
        </span>
      )}
    </div>
  );
  const body = (
    <div className="p-5">
      <h3 className="t-card-title text-text">{item.title}</h3>
      {item.creditsText && <p className="mt-1 t-small text-subtle">{item.creditsText}</p>}
    </div>
  );
  const card = `group block h-full overflow-hidden rounded-lg border border-border bg-surface text-left shadow-md ${liftClass}`;

  if (playback.kind === 'link') {
    return (
      <a href={playback.url} target="_blank" rel="noopener" className={card} data-halo>
        {media}
        {body}
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    );
  }
  if (playback.kind === 'none') {
    return (
      <div className={card} data-halo>
        {media}
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${card} w-full`}
      aria-haspopup="dialog"
      data-halo
    >
      {media}
      {body}
      <span className="sr-only">Play</span>
    </button>
  );
}

function Lightbox({ item, onClose }: { item: GalleryItem; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal?.();
    return () => element.close?.();
  }, []);
  const { playback } = item;

  return (
    <dialog
      ref={dialog}
      aria-label={item.title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[min(64rem,calc(100vw-2rem))] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-4 pb-3 text-white">
        <p className="truncate t-body-sm font-medium">{item.title}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-10 shrink-0 place-items-center rounded-sm border border-white/30 text-white hover:border-white/60"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="overflow-hidden rounded-lg bg-black">
        {playback.kind === 'video' && (
          <video
            src={playback.url}
            poster={playback.poster ?? undefined}
            controls
            autoPlay
            playsInline
            className="aspect-video w-full"
          />
        )}
        {playback.kind === 'youtube' && (
          <iframe
            src={playback.embedUrl}
            title={item.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            className="aspect-video w-full"
          />
        )}
        {playback.kind === 'audio' && (
          <div className="p-6">
            <audio src={playback.url} controls autoPlay className="w-full" />
          </div>
        )}
      </div>
    </dialog>
  );
}
