import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { Bars3D, type AxisDef } from '../../core/three/index.ts';
import type { DistributionSpec } from '../../shared/distributionSpecs.ts';

interface FamilyBarsProps {
  spec: DistributionSpec;
  /** Current values of every parameter of the distribution. */
  values: Record<string, number>;
  /** Parameter swept front to back and its values, current one included. */
  sweepKey: string;
  rows: readonly number[];
  /** Values k shown left to right. */
  columns: readonly number[];
  xName: string;
  onPick: (value: number) => void;
}

/** Headroom above the tallest bar, so its written value stays inside the box. */
const HEADROOM = 1.12;

/**
 * The whole family at once: one row of bars P(X = k) for each value of the
 * shaping parameter. The row of the current value is highlighted and is the
 * same distribution as the flat chart; clicking another row selects it.
 */
export function FamilyBars({
  spec,
  values,
  sweepKey,
  rows,
  columns,
  xName,
  onPick,
}: FamilyBarsProps) {
  const parameter = spec.parameters.find((candidate) => candidate.key === sweepKey);
  const symbol = parameter?.symbol ?? sweepKey;
  const current = values[sweepKey];

  const masses = useMemo(
    () =>
      rows.map((value) => {
        const distribution = spec.create({ ...values, [sweepKey]: value });
        return columns.map((k) => {
          const mass = distribution.kind === 'discrete' ? distribution.pmf(k) : 0;
          return Number.isFinite(mass) ? mass : 0;
        });
      }),
    [spec, values, sweepKey, rows, columns],
  );
  const peak = Math.max(...masses.flat(), 0.01);
  const z = useMemo<AxisDef>(
    () => ({
      name: 'probabilidad P(X = k)',
      min: 0,
      max: Number((peak * HEADROOM).toPrecision(2)),
    }),
    [peak],
  );
  const rowLabels = useMemo(
    () => rows.map((value) => `${symbol} = ${formatNumber(value, 2)}`),
    [rows, symbol],
  );
  const columnLabels = useMemo(() => columns.map(String), [columns]);
  const currentRow = rows.indexOf(current ?? Number.NaN);
  const highlight = useMemo(
    () => (currentRow < 0 ? [] : columns.map((_, column) => [currentRow, column] as const)),
    [currentRow, columns],
  );
  const describe = useMemo(
    () => (row: number, column: number, value: number) => [
      `${rowLabels[row] ?? ''}, k = ${columnLabels[column] ?? ''}`,
      `P(X = k) = ${formatNumber(value, 4)}`,
    ],
    [rowLabels, columnLabels],
  );

  return (
    <Bars3D
      label={`Familia ${spec.label}: una fila de probabilidades por cada valor de ${symbol}; resaltada la fila ${symbol} = ${formatNumber(current ?? 0, 2)}`}
      columns={columnLabels}
      rows={rowLabels}
      values={masses}
      xName={xName}
      yName={parameter?.label ?? sweepKey}
      z={z}
      highlight={highlight}
      valueLabels="highlight"
      describe={describe}
      onSelect={({ row }) => {
        const value = rows[row];
        if (value !== undefined) onPick(value);
      }}
      note={`Fila resaltada: ${symbol} = ${formatNumber(current ?? 0, 2)}, la misma distribución de la vista plana. Un clic en otra fila la selecciona`}
    />
  );
}
