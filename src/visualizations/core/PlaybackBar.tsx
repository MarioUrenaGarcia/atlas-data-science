import { ChevronLast, Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react';
import { strings } from '../../app/strings.ts';
import { Button } from '../../components/ui/Button.tsx';
import { StepTimeline } from './StepTimeline.tsx';
import styles from './VizFrame.module.css';
import { SPEEDS, type Playback, type Speed } from './usePlayback.ts';

export function PlaybackBar({ playback }: { playback: Playback }) {
  const { timeline } = playback;
  return (
    <div className={styles.playbackBlock}>
      <div className={styles.playback} role="group" aria-label={strings.viz.playback}>
        <Button
          size="small"
          variant="primary"
          iconOnly
          onClick={playback.toggle}
          disabled={playback.done || playback.preparing}
          aria-label={playback.playing ? strings.viz.pause : strings.viz.play}
          title={playback.playing ? strings.viz.pause : strings.viz.play}
        >
          {playback.playing ? (
            <Pause size={16} aria-hidden="true" />
          ) : (
            <Play size={16} aria-hidden="true" />
          )}
        </Button>
        {timeline && (
          <Button
            size="small"
            iconOnly
            onClick={timeline.stepBack}
            disabled={timeline.index <= 0 || playback.preparing}
            aria-label={strings.viz.stepBack}
            title={strings.viz.stepBack}
          >
            <StepBack size={16} aria-hidden="true" />
          </Button>
        )}
        <Button
          size="small"
          iconOnly
          onClick={playback.stepOnce}
          disabled={playback.done || playback.preparing}
          aria-label={strings.viz.step}
          title={strings.viz.step}
        >
          <StepForward size={16} aria-hidden="true" />
        </Button>
        {playback.skipToEnd && (
          <Button
            size="small"
            iconOnly
            onClick={playback.skipToEnd}
            disabled={playback.done || playback.skipping || playback.preparing}
            aria-label={strings.viz.skipToEnd}
            title={strings.viz.skipToEnd}
          >
            <ChevronLast size={16} aria-hidden="true" />
          </Button>
        )}
        <Button
          size="small"
          iconOnly
          onClick={playback.restart}
          aria-label={strings.viz.restart}
          title={strings.viz.restart}
        >
          <RotateCcw size={16} aria-hidden="true" />
        </Button>
        <label className={styles.speed}>
          <span className="visually-hidden">{strings.viz.speed}</span>
          <select
            value={playback.speed}
            onChange={(event) => playback.setSpeed(Number(event.target.value) as Speed)}
            aria-label={strings.viz.speed}
          >
            {SPEEDS.map((speed) => (
              <option key={speed} value={speed}>
                {speed}x
              </option>
            ))}
          </select>
        </label>
        {playback.done && <span className={styles.finished}>{strings.viz.finished}</span>}
      </div>
      {timeline && <StepTimeline timeline={timeline} />}
    </div>
  );
}
