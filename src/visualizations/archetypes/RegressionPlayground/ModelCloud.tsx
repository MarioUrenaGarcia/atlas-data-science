import type { SubsetModel } from '../../../lib/regression/selection.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { YAxisTitle } from './YAxisTitle.tsx';

/** Horizontal spread of the models of one size, so that models with equal size do not overlap. */
const SPREAD = 0.32;

interface ModelCloudProps {
  models: readonly SubsetModel[];
  p: number;
  value: (model: SubsetModel) => number;
  yLabel: string;
  label: string;
  /** Best model of each size, joined by a line; sizes above `revealed` are hidden. */
  best?: readonly SubsetModel[];
  revealed?: number;
  /** Masks of a search path, drawn in order. */
  path?: readonly number[];
  selected?: number;
  trueMask?: number;
  /** Extra reference line over the model size, such as Cp = k + 1. */
  reference?: (size: number) => number;
}

/** Position inside its size column of a model, by its rank among the models of that size. */
function offsets(models: readonly SubsetModel[]): Map<number, number> {
  const groups = new Map<number, SubsetModel[]>();
  for (const m of models) groups.set(m.size, [...(groups.get(m.size) ?? []), m]);
  const result = new Map<number, number>();
  for (const group of groups.values()) {
    group.forEach((m, i) => result.set(m.mask, group.length === 1 ? 0 : -SPREAD + (2 * SPREAD * i) / (group.length - 1)));
  }
  return result;
}

/**
 * Every candidate model as a dot over its number of predictors and its
 * criterion value, the picture of an all subsets search.
 */
export function ModelCloud({ models, p, value, yLabel, label, best, revealed = p, path, selected, trueMask, reference }: ModelCloudProps) {
  const shift = offsets(models);
  const values = models.map(value).filter(Number.isFinite);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const pad = (high - low) * 0.08 || 1;
  const byMask = new Map(models.map((m) => [m.mask, m]));
  const at = (m: SubsetModel) => m.size + (shift.get(m.mask) ?? 0);
  return (
    <FunctionPlot
      xDomain={[-0.6, p + 0.6]}
      yDomain={[low - pad, high + pad]}
      aspect={0.8}
      xLabel="número de predictores"
      label={label}
      curves={reference ? [{ f: reference, color: DATA_COLORS.negative, width: 1.2, dashed: true }] : []}
      overlay={(scales) => <YAxisTitle box={scales.box} text={yLabel} />}
    >
      {(scales) => {
        const shownBest = (best ?? []).filter((m) => m.size <= revealed);
        const pathModels = (path ?? []).map((mask) => byMask.get(mask)).filter((m): m is SubsetModel => Boolean(m));
        return (
          <g aria-hidden="true">
            {models.map((m) => (
              <circle key={m.mask} cx={scales.x(at(m))} cy={scales.y(value(m))} r={2.6} fill={DATA_COLORS.muted} fillOpacity={0.55} />
            ))}
            {shownBest.length > 1 && (
              <polyline points={shownBest.map((m) => `${scales.x(at(m))},${scales.y(value(m))}`).join(' ')} fill="none" stroke={DATA_COLORS.primary} strokeWidth={2} />
            )}
            {shownBest.map((m) => (
              <circle key={`b${m.mask}`} cx={scales.x(at(m))} cy={scales.y(value(m))} r={4.5} fill={DATA_COLORS.primary} />
            ))}
            {pathModels.length > 1 && (
              <polyline points={pathModels.map((m) => `${scales.x(at(m))},${scales.y(value(m))}`).join(' ')} fill="none" stroke={DATA_COLORS.secondary} strokeWidth={2.2} />
            )}
            {pathModels.map((m, i) => (
              <circle key={`p${i}`} cx={scales.x(at(m))} cy={scales.y(value(m))} r={4} fill={DATA_COLORS.secondary} />
            ))}
            {trueMask !== undefined && byMask.get(trueMask) && (
              <circle cx={scales.x(at(byMask.get(trueMask) as SubsetModel))} cy={scales.y(value(byMask.get(trueMask) as SubsetModel))} r={8} fill="none" stroke={DATA_COLORS.tertiary} strokeWidth={2} strokeDasharray="3 2" />
            )}
            {selected !== undefined && byMask.get(selected) && (
              <circle cx={scales.x(at(byMask.get(selected) as SubsetModel))} cy={scales.y(value(byMask.get(selected) as SubsetModel))} r={7} fill="none" stroke={DATA_COLORS.text} strokeWidth={2.2} />
            )}
          </g>
        );
      }}
    </FunctionPlot>
  );
}
