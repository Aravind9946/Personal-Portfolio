// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fixtureContent } from '../lib/content';
import { CompareSlider } from './CompareSlider';
import { NowSinging } from './NowSinging';
import { Passions } from './Passions';

describe('Passions', () => {
  const passions = fixtureContent().views.creator.creatorPassions;

  it('shows the chosen passion and moves with the arrow keys', async () => {
    const user = userEvent.setup();
    render(<Passions title="Tap a passion" passions={passions} firstId={passions[0]!.id} />);
    expect(screen.getByRole('radio', { name: 'Singing' })).toBeChecked();
    expect(screen.getByText(/music is home/)).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Acting' }));
    expect(screen.getByText('Acting.')).toBeInTheDocument();
    expect(screen.queryByText(/music is home/)).toBeNull();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Filmmaking' })).toHaveFocus();
  });
});

describe('NowSinging', () => {
  const props = {
    label: 'Now singing',
    title: '[SONG TITLE] — cover',
    credits: 'Vocals by Aravind',
  };

  beforeEach(() => {
    // jsdom has no media playback; the card pauses its audio when it unmounts.
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  });

  it('plays and pauses the uploaded audio', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (
      this: HTMLMediaElement,
    ) {
      this.dispatchEvent(new Event('play'));
      return Promise.resolve();
    });
    const user = userEvent.setup();
    const { container } = render(<NowSinging {...props} audioUrl="/song.mp3" link={null} />);
    await user.click(screen.getByRole('button', { name: 'Play [SONG TITLE] — cover' }));
    expect(play).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Pause [SONG TITLE] — cover' })).toBeInTheDocument();

    const audio = container.querySelector('audio')!;
    Object.defineProperty(audio, 'duration', { value: 200 });
    Object.defineProperty(audio, 'currentTime', { value: 50 });
    fireEvent.timeUpdate(audio);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '25');
  });

  it('opens the link when there is no audio, and is greyed out with neither', () => {
    const { rerender } = render(
      <NowSinging {...props} audioUrl={null} link="https://www.youtube.com/watch?v=dQw4w9WgXcQ" />,
    );
    expect(screen.getByRole('link', { name: /Listen to/ })).toHaveAttribute('target', '_blank');
    rerender(<NowSinging {...props} audioUrl={null} link={null} />);
    expect(screen.getByRole('button', { name: /Play/ })).toBeDisabled();
  });
});

describe('CompareSlider', () => {
  it('moves the split with the range input', () => {
    const { container } = render(
      <CompareSlider
        before={null}
        after={null}
        beforeCaption="[RAW FOOTAGE]"
        afterCaption="[AI + VFX FINAL]"
      />,
    );
    const slider = screen.getByRole('slider', { name: 'Before / after' });
    expect(slider).toHaveValue('50');
    fireEvent.change(slider, { target: { value: '30' } });
    expect(container.querySelector('[style*="clip-path"]')).toHaveStyle({
      clipPath: 'inset(0 70% 0 0)',
    });
    expect(slider).toHaveAttribute('aria-valuetext', '30% before');
  });
});
