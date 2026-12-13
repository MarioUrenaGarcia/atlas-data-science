import { useMemo, type ReactNode } from 'react';
import type { StorySpec } from './builders/story.ts';
import type { CameraView } from './runtime.ts';
import { ThreeStage } from './ThreeStage.tsx';
import styles from './three.module.css';
import { STORY_VIEW } from './views.ts';

/** A stage is a wide strip: half as tall as it is wide, never shorter than a phone can read. */
const STORY_ASPECT = 0.5;
const STORY_MIN_HEIGHT = 240;

const loadStory = () => import('./builders/story.ts').then((module) => module.storyBuilder);

export interface StoryStage3DProps extends StorySpec {
  label: string;
  view?: CameraView;
  aspect?: number;
  /** Receives the id of the clicked actor. */
  onSelect?: (id: string) => void;
  /** HTML over the scene, such as a clock or a counter with the current numbers. */
  overlay?: ReactNode;
  note?: string | null;
  /** Flat version of the scene for browsers without WebGL, usually the SVG illustration. */
  fallback?: ReactNode;
}

/**
 * Three-dimensional stage for the story of a concept. Actors keep their id
 * between renders and walk to new positions; scenery and floor must keep
 * their identity (module constants or useMemo) to avoid rebuilding the set.
 */
export function StoryStage3D({
  label,
  view = STORY_VIEW,
  aspect = STORY_ASPECT,
  onSelect,
  overlay,
  note = null,
  fallback,
  actors,
  scenery,
  floor,
}: StoryStage3DProps) {
  const props = useMemo<StorySpec>(() => ({ actors, scenery, floor }), [actors, scenery, floor]);
  return (
    <ThreeStage
      load={loadStory}
      props={props}
      view={view}
      label={label}
      aspect={aspect}
      minHeight={STORY_MIN_HEIGHT}
      overlay={overlay}
      note={note}
      onSelect={onSelect ? (value) => onSelect(String(value)) : undefined}
      fallback={
        fallback ?? (
          <ul className={styles.fallbackList} aria-label={label}>
            {actors.map((actor) => (
              <li key={actor.id}>{actor.description ?? actor.label ?? actor.id}</li>
            ))}
          </ul>
        )
      }
    />
  );
}
