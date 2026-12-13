import { useMemo } from 'react';
import { DensityHistogram, type HistogramCurve } from '../../shared/DensityHistogram.tsx';
import { binValues, makeBins } from '../../shared/binning.ts';

export interface VerticalMarker {
  value: number;
  color: string;
  dashed?: boolean;
}

interface SliceHistogramProps {
  values: readonly number[];
  domain: [number, number];
  /** Spacing and one atom of a lattice distribution, so bins hold whole atoms. */
  lattice?: { spacing: number; origin: number } | null;
  markers?: readonly VerticalMarker[];
  curves?: readonly HistogramCurve[];
  label: string;
  axisLabel: string;
  aspect?: number;
}

/** Histogram of the values of all paths at the current time, with vertical markers. */
export function SliceHistogram({
  values,
  domain,
  lattice = null,
  markers = [],
  curves = [],
  label,
  axisLabel,
  aspect = 0.32,
}: SliceHistogramProps) {
  const bins = useMemo(() => makeBins(domain[0], domain[1], lattice), [domain, lattice]);
  const densities = useMemo(() => binValues(values, bins), [values, bins]);
  return (
    <DensityHistogram
      start={bins.start}
      width={bins.width}
      densities={densities}
      curves={curves}
      domain={domain}
      label={label}
      axisLabel={axisLabel}
      aspect={aspect}
      minTop={1e-9}
    >
      {({ x, box }) =>
        markers.map((marker, index) => (
          <line
            key={index}
            aria-hidden="true"
            x1={x(marker.value)}
            x2={x(marker.value)}
            y1={box.inner.top}
            y2={box.inner.top + box.inner.height}
            stroke={marker.color}
            strokeWidth={2.5}
            strokeDasharray={marker.dashed ? '6 4' : undefined}
          />
        ))
      }
    </DensityHistogram>
  );
}
