import { useId, useState } from 'react';

interface Image {
  url: string;
  alt: string;
}

interface Props {
  before: Image | null;
  after: Image | null;
  beforeCaption: string;
  afterCaption: string;
}

/**
 * Before / after (DESIGN.md §3.5): drag the ⇆ handle across the picture, or use the range below.
 * One native range input drives both (it covers the picture, invisible), so keys work too.
 */
export function CompareSlider({ before, after, beforeCaption, afterCaption }: Props) {
  const [position, setPosition] = useState(50);
  const id = useId();
  const layer = (image: Image | null, placeholder: string) =>
    image ? (
      <img
        src={image.url}
        alt={image.alt}
        loading="lazy"
        className="absolute inset-0 size-full object-cover"
      />
    ) : (
      <div aria-hidden="true" className={`absolute inset-0 ${placeholder}`} />
    );
  const caption =
    'absolute bottom-3 rounded-xs bg-black/45 px-2 py-1 t-small font-medium text-white backdrop-blur-sm';

  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-lg border border-border">
        {layer(after, 'compare-placeholder-after')}
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
          {layer(before, 'compare-placeholder-before')}
          {beforeCaption && <span className={`${caption} left-3`}>{beforeCaption}</span>}
        </div>
        {afterCaption && (
          <span className={`${caption} right-3`} style={{ opacity: position > 85 ? 0 : 1 }}>
            {afterCaption}
          </span>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white"
          style={{ left: `${position}%` }}
        >
          <span className="absolute top-1/2 left-1/2 grid size-10 -translate-1/2 place-items-center rounded-full bg-white text-black shadow-lg">
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M8 7l-4 5 4 5M16 7l4 5-4 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <label htmlFor={id} className="t-small text-subtle">
          Before
        </label>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label="Before / after"
          aria-valuetext={`${position}% before`}
          className="h-1 flex-1 cursor-pointer accent-accent"
        />
        <span className="t-small text-subtle">After</span>
      </div>
    </div>
  );
}
