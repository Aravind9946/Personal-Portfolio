import { useEffect, useRef, useState } from 'react';

interface Props {
  label: string;
  title: string;
  credits: string;
  /** Uploaded audio for the song; else `link` opens in a new tab; neither = button greyed out. */
  audioUrl: string | null;
  link: string | null;
}

/**
 * "Now singing" card (DESIGN.md §3.3, agreed for design question 11): plays the uploaded audio with
 * a progress bar. The bouncing equaliser comes with the animations (M19) via `data-playing`.
 */
export function NowSinging({ label, title, credits, audioUrl, link }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const element = audio.current;
    return () => element?.pause();
  }, []);

  const buttonClass =
    'grid size-12 shrink-0 place-items-center rounded-full bg-pill text-pill-fg shadow-md transition-transform active:scale-95 disabled:opacity-40 motion-reduce:active:scale-100';
  const icon = playing ? (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="ml-0.5 size-5" fill="currentColor" aria-hidden="true">
      <path d="M7 4.5v15l13-7.5z" />
    </svg>
  );

  return (
    <div
      className="rounded-lg border border-border bg-surface p-5 shadow-lg md:p-6"
      data-playing={playing}
    >
      <p className="t-eyebrow text-accent-text">{label}</p>
      <div className="mt-4 flex items-center gap-4">
        {audioUrl ? (
          <button
            type="button"
            className={buttonClass}
            aria-label={playing ? `Pause ${title}` : `Play ${title}`}
            onClick={() => {
              const element = audio.current;
              if (!element) return;
              if (element.paused) void element.play().catch(() => setPlaying(false));
              else element.pause();
            }}
          >
            {icon}
          </button>
        ) : link ? (
          <a
            href={link}
            target="_blank"
            rel="noopener"
            className={buttonClass}
            aria-label={`Listen to ${title} (opens in a new tab)`}
          >
            {icon}
          </a>
        ) : (
          <button type="button" className={buttonClass} disabled aria-label={`Play ${title}`}>
            {icon}
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate t-h4 text-text">{title}</p>
          {credits && <p className="mt-0.5 truncate t-small text-subtle">{credits}</p>}
        </div>
        <span aria-hidden="true" className="flex h-6 items-end gap-[3px]" data-equaliser>
          {[0.45, 0.9, 0.6, 1, 0.35].map((height, index) => (
            <span
              key={index}
              className="w-[3px] rounded-full bg-accent"
              style={{ height: `${height * 100}%` }}
            />
          ))}
        </span>
      </div>
      <div
        className="mt-5 h-1 overflow-hidden rounded-full bg-surface-2"
        role="progressbar"
        aria-label="Song progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${progress * 100}%` }} />
      </div>
      {audioUrl && (
        <audio
          ref={audio}
          src={audioUrl}
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            setProgress(0);
          }}
          onTimeUpdate={(event) => {
            const { currentTime, duration } = event.currentTarget;
            if (duration > 0) setProgress(currentTime / duration);
          }}
        />
      )}
    </div>
  );
}
