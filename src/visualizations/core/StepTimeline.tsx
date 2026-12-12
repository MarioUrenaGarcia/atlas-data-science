import { useEffect, useRef, type KeyboardEvent } from 'react';
import { strings } from '../../app/strings.ts';
import styles from './StepTimeline.module.css';
import type { PlaybackTimeline } from './usePlayback.ts';
import { stepAction, type StepAction } from './useStepTimeline.ts';

const LIST_KEYS: Readonly<Record<string, StepAction>> = {
  ArrowDown: { type: 'next' },
  ArrowRight: { type: 'next' },
  ArrowUp: { type: 'back' },
  ArrowLeft: { type: 'back' },
  Home: { type: 'first' },
  End: { type: 'last' },
};

/**
 * Slider over every step of the animation and, when the animation names its
 * steps, the list of them with the current one marked. Both move the same
 * index, so the list can be read as a table of contents of the process.
 */
export function StepTimeline({ timeline }: { timeline: PlaybackTimeline }) {
  const { index, count, labels, goTo } = timeline;
  const listRef = useRef<HTMLOListElement>(null);
  const focusCurrent = useRef(false);
  const currentLabel = labels?.[index];

  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !item) return;
    // Keeps the current step visible inside the list without scrolling the page.
    const top = item.offsetTop - list.offsetTop;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (top + item.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top + item.offsetHeight - list.clientHeight;
    }
    if (focusCurrent.current) {
      focusCurrent.current = false;
      item.focus();
    }
  }, [index]);

  // The list is a single tab stop (the current step); the arrow keys, Home and
  // End move between steps, so a process with hundreds of steps does not fill
  // the tab order.
  const onListKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    const action = LIST_KEYS[event.key];
    if (!action) return;
    event.preventDefault();
    // The frame also listens to these keys; the list handles them on its own.
    event.stopPropagation();
    focusCurrent.current = true;
    goTo(stepAction(index, action, count));
  };

  return (
    <div className={styles.timeline}>
      <div className={styles.sliderRow}>
        <span className={styles.sliderLabel} aria-hidden="true">
          {strings.viz.stepOf(index, count)}
        </span>
        <input
          type="range"
          className={styles.slider}
          min={0}
          max={count}
          step={1}
          value={index}
          aria-label={strings.viz.timeline}
          aria-valuetext={strings.viz.stepValue(index, count, currentLabel)}
          onChange={(event) => goTo(Number(event.target.value))}
        />
      </div>
      {labels && labels.length > 0 && (
        <ol
          ref={listRef}
          className={styles.list}
          aria-label={strings.viz.stepList}
          onKeyDown={onListKeyDown}
        >
          {labels.slice(0, count + 1).map((label, position) => (
            <li key={position}>
              <button
                type="button"
                className={position === index ? `${styles.item} ${styles.current}` : styles.item}
                aria-current={position === index ? 'step' : undefined}
                tabIndex={position === index ? 0 : -1}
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
