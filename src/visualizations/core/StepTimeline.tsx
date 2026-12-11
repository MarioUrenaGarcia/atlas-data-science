import { useEffect, useId, useRef } from 'react';
import { strings } from '../../app/strings.ts';
import styles from './StepTimeline.module.css';
import type { PlaybackTimeline } from './usePlayback.ts';

/**
 * Slider over every step of the animation and, when the animation names its
 * steps, the list of them with the current one marked. Both move the same
 * index, so the list can be read as a table of contents of the process.
 */
export function StepTimeline({ timeline }: { timeline: PlaybackTimeline }) {
  const { index, count, labels, goTo } = timeline;
  const sliderId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const currentLabel = labels?.[index];

  // Keeps the current step visible inside the list without scrolling the page.
  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !item) return;
    const top = item.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (top + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + item.offsetHeight - list.clientHeight;
    }
  }, [index]);

  return (
    <div className={styles.timeline}>
      <div className={styles.sliderRow}>
        <label htmlFor={sliderId} className={styles.sliderLabel}>
          {strings.viz.stepOf(index, count)}
        </label>
        <input
          id={sliderId}
          type="range"
          className={styles.slider}
          min={0}
          max={count}
          step={1}
          value={index}
          aria-valuetext={strings.viz.stepValue(index, count, currentLabel)}
          onChange={(event) => goTo(Number(event.target.value))}
        />
      </div>
      {labels && labels.length > 0 && (
        <ol ref={listRef} className={styles.list} aria-label={strings.viz.stepList}>
          {labels.slice(0, count + 1).map((label, position) => (
            <li key={position}>
              <button
                type="button"
                className={position === index ? `${styles.item} ${styles.current}` : styles.item}
                aria-current={position === index ? 'step' : undefined}
                onClick={() => goTo(position)}
              >
                <span className={styles.number}>{position}</span>
                <span className={styles.text}>{label}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
