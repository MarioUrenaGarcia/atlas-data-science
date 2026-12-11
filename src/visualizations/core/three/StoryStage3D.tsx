import { useMemo, type ReactNode } from 'react';
import type { StorySpec } from './builders/story.ts';
import type { CameraView } from './runtime.ts';
import { ThreeStage } from './ThreeStage.tsx';
import { STORY_VIEW } from './views.ts';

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
  aspect = 0.5,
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
      minHeight={240}
      overlay={overlay}
      note={note}
      onSelect={onSelect ? (value) => onSelect(String(value)) : undefined}
      fallback={fallback}
    />
  );
}
