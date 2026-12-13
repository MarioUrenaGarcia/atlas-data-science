import { useMemo, type ReactNode } from 'react';
import { strings } from '../../../app/strings.ts';
import { ContourMap } from '../plane/ContourMap.tsx';
import type { SurfaceSpec } from './builders/surface.ts';
import type { CameraView } from './runtime.ts';
import { ThreeStage } from './ThreeStage.tsx';
import { DEFAULT_VIEW } from './views.ts';

const loadSurface = () => import('./builders/surface.ts').then((module) => module.surfaceBuilder);

export interface SurfacePlot3DProps extends SurfaceSpec {
  /** Short description of what the surface shows, for assistive technology. */
  label: string;
  view?: CameraView;
  aspect?: number;
  onSelect?: (point: { x: number; y: number }) => void;
  overlay?: ReactNode;
  /** Note under the scene; by default it warns when peaks are clipped. */
  note?: string | null;
}

const CLIP_PROBE = 40;

/** True when f exceeds the top of the z axis somewhere on a coarse grid. */
function hasClippedPeaks(spec: SurfaceSpec): boolean {
  for (let j = 0; j <= CLIP_PROBE; j += 1) {
    for (let i = 0; i <= CLIP_PROBE; i += 1) {
      const x = spec.x.min + ((spec.x.max - spec.x.min) * i) / CLIP_PROBE;
      const y = spec.y.min + ((spec.y.max - spec.y.min) * j) / CLIP_PROBE;
      if (spec.f(x, y) > spec.z.max) return true;
    }
  }
  return false;
}

/**
 * Surface z = f(x, y) in real 3D with numbered axes, level curves on the
 * surface and the floor, highlighted points, slices and a path, a second
 * translucent surface (such as a tangent plane) and arrows on the floor or
 * on the surface.
 * f, the axis objects and levels must keep their identity between renders
 * (useMemo or module constants): a new identity rebuilds the whole mesh.
 * Without WebGL the same function is shown as a contour map.
 */
export function SurfacePlot3D({
  label,
  view = DEFAULT_VIEW,
  aspect,
  onSelect,
  overlay,
  note,
  ...spec
}: SurfacePlot3DProps) {
  const {
    f,
    x,
    y,
    z,
    resolution,
    levels,
    highlightLevel,
    point,
    points,
    slice,
    slices,
    secondary,
    arrows,
    path,
    describe,
    selectable,
  } = spec;
  // A new inline handler on every render must not rebuild the scene; only its presence matters.
  const hasHandler = Boolean(onSelect);
  const props = useMemo<SurfaceSpec>(
    () => ({
      f,
      x,
      y,
      z,
      resolution,
      levels,
      highlightLevel,
      point,
      points,
      slice,
      slices,
      secondary,
      arrows,
      path,
      describe,
      selectable: selectable ?? hasHandler,
    }),
    [
      f,
      x,
      y,
      z,
      resolution,
      levels,
      highlightLevel,
      point,
      points,
      slice,
      slices,
      secondary,
      arrows,
      path,
      describe,
      selectable,
      hasHandler,
    ],
  );
  const clipped = useMemo(() => hasClippedPeaks({ f, x, y, z }), [f, x, y, z]);
  const domain = useMemo<[[number, number], [number, number]]>(
    () => [
      [x.min, x.max],
      [y.min, y.max],
    ],
    [x, y],
  );
  return (
    <ThreeStage
      load={loadSurface}
      props={props}
      view={view}
      label={label}
      aspect={aspect}
      overlay={overlay}
      note={note === undefined ? (clipped ? strings.viz3d.clippedPeaks : null) : note}
      onSelect={onSelect ? (value) => onSelect(value as { x: number; y: number }) : undefined}
      fallback={<ContourMap f={f} domain={domain} label={label} />}
    />
  );
}
