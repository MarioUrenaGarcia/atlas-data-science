import { useMemo, type ReactNode } from 'react';
import type { CloudSpec } from './builders/cloud.ts';
import type { CameraView } from './runtime.ts';
import { ThreeStage } from './ThreeStage.tsx';
import { DEFAULT_VIEW } from './views.ts';

const loadCloud = () => import('./builders/cloud.ts').then((module) => module.cloudBuilder);

export interface PointCloud3DProps extends CloudSpec {
  label: string;
  view?: CameraView;
  aspect?: number;
  /** Receives the index of the clicked point. */
  onSelect?: (index: number) => void;
  overlay?: ReactNode;
  note?: string | null;
  /** Flat view shown without WebGL, such as a scatter plot of two coordinates. */
  fallback?: ReactNode;
}

/**
 * Point cloud in real 3D with numbered axes, colors by group and optional
 * floor shadows, normal ellipsoid and fitted surface. The axis objects must
 * keep their identity between renders so the axes are not rebuilt.
 */
export function PointCloud3D({
  label,
  view = DEFAULT_VIEW,
  aspect,
  onSelect,
  overlay,
  note = null,
  fallback,
  ...spec
}: PointCloud3DProps) {
  const { points, x, y, z, groups, ellipsoid, surface, floorShadow, highlight, describe } = spec;
  const props = useMemo<CloudSpec>(
    () => ({ points, x, y, z, groups, ellipsoid, surface, floorShadow, highlight, describe }),
    [points, x, y, z, groups, ellipsoid, surface, floorShadow, highlight, describe],
  );
  return (
    <ThreeStage
      load={loadCloud}
      props={props}
      view={view}
      label={label}
      aspect={aspect}
      overlay={overlay}
      note={note}
      onSelect={onSelect ? (value) => onSelect(value as number) : undefined}
      fallback={fallback}
    />
  );
}
