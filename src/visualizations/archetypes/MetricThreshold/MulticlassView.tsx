import { useMemo } from 'react';
import { multiclassAverages } from '../../../lib/ml/metrics.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS, seriesColor } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import styles from './MetricThreshold.module.css';
import type { MetricThresholdConfig } from './schema.ts';

const TOTAL = 1000;
const DEFAULT_CLASSES = ['Común', 'Intermedia', 'Rara'];
const f3 = (x: number) => formatNumber(x, 3);
/** Fraction of the rare class sensitivity added per playback step, and steps per second. */
const SWEEP_STEP = 0.05;
const SWEEP_STEPS_PER_SECOND = 5;

/**
 * Confusion matrix of three classes built from the share of the rare class
 * and the recall on each class; the misses of a class are split evenly
 * between the other two.
 */
function buildMatrix(rareShare: number, recalls: readonly number[]): number[][] {
  const middle = 0.3;
  const shares = [1 - middle - rareShare, middle, rareShare];
  return shares.map((share, i) => {
    const count = Math.round(share * TOTAL);
    const hits = Math.round(count * (recalls[i] ?? 0));
    const miss = count - hits;
    const first = Math.floor(miss / 2);
    return [0, 1, 2].map((j) => (j === i ? hits : j === (i + 1) % 3 ? first : miss - first));
  });
}

interface MulticlassViewProps {
  config: MetricThresholdConfig;
  title: string;
}

/**
 * Averaging metrics over several classes. The macro average gives each
 * class the same weight, so a rare class that is classified badly pulls
 * it down; the micro average pools all decisions and is dominated by the
 * common classes; the weighted average weights each class by its size.
 */
export function MulticlassView({ config, title }: MulticlassViewProps) {
  const initial = config.valores ?? {};
  const fixed = config.matriz;
  const names = config.clases ?? DEFAULT_CLASSES;
  const definitions = useMemo<ParameterDefinition[]>(
    () =>
      fixed
        ? []
        : [
            num('rara', 'Proporción de la clase rara', 'π₃', 0.01, 0.3, 0.01, initial.rara ?? 0.05, 2),
            num('recall3', 'Sensibilidad en la clase rara', 'R₃', 0, 1, 0.05, initial.recall3 ?? 0.3, 2),
            num('recall1', 'Sensibilidad en la clase común', 'R₁', 0.5, 1, 0.05, initial.recall1 ?? 0.95, 2),
          ],
    [fixed, initial.rara, initial.recall3, initial.recall1],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  // Opens at the chosen sensitivity of the rare class; a restart raises it from 0 so the
  // macro average can be seen climbing while the micro average barely moves.
  const targetRecall = Number(v.recall3);
  const [progress, setProgress] = useResettableState(`${v.rara}|${v.recall1}|${targetRecall}`, () => 1);
  const playback = usePlayback({
    step: () => setProgress((p) => Math.min(1, p + SWEEP_STEP)),
    reset: () => setProgress(() => 0),
    rate: SWEEP_STEPS_PER_SECOND,
    done: Boolean(fixed) || progress >= 1 || targetRecall === 0,
    autoplay: false,
  });
  const matrix = fixed ?? buildMatrix(Number(v.rara), [Number(v.recall1), 0.8, targetRecall * progress]);
  const avg = multiclassAverages(matrix);
  const k = matrix.length;
  const rowSums = matrix.map((row) => row.reduce((s, x) => s + x, 0));
  const description =
    `Matriz de ${k} clases. F1 por clase: ${avg.f1.map((f, i) => `${names[i] ?? i + 1} ${f3(f)}`).join(', ')}. ` +
    `Promedio macro ${f3(avg.macroF1)}, micro ${f3(avg.microF1)} y ponderado ${f3(avg.weightedF1)}.`;
  const lines = [
    { label: 'macro', value: avg.macroF1, color: DATA_COLORS.secondary },
    { label: 'micro', value: avg.microF1, color: DATA_COLORS.primary },
    { label: 'ponderado', value: avg.weightedF1, color: DATA_COLORS.tertiary },
  ];

  return (
    <VizFrame
      title={title}
      playback={fixed ? undefined : playback}
      parameters={fixed ? undefined : { ...parameters, values: v }}
      readouts={[
        ...avg.f1.map((f, i) => ({ label: `F1 de ${names[i] ?? i + 1}`, value: f3(f), color: seriesColor(i + 3) })),
        { label: 'F1 macro', value: f3(avg.macroF1), color: DATA_COLORS.secondary },
        { label: 'F1 micro (igual a la exactitud)', value: f3(avg.microF1), color: DATA_COLORS.primary },
        { label: 'F1 ponderado', value: f3(avg.weightedF1), color: DATA_COLORS.tertiary },
      ]}
      legend={lines.map((l) => ({ label: `Promedio ${l.label}`, color: l.color, shape: 'dashed' as const }))}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`F_1^{\\text{macro}} = \\frac{1}{${k}}\\sum_{c} F_1^{(c)} = ${f3(avg.macroF1)},\\quad F_1^{\\text{micro}} = \\frac{\\sum_c VP_c}{n} = ${f3(avg.microF1)},\\quad F_1^{\\text{pond}} = \\sum_c \\frac{n_c}{n} F_1^{(c)} = ${f3(avg.weightedF1)}`}
      />
      <ChartSvg label={description} aspect={0.42} minHeight={200} maxHeight={300}>
        {(box) => {
          const barWidth = box.inner.width / (k * 1.6);
          const y = (value: number) => box.inner.top + box.inner.height * (1 - value);
          return (
            <g aria-hidden="true">
              {[0, 0.25, 0.5, 0.75, 1].map((t) => (
                <g key={t}>
                  <line x1={box.inner.left} x2={box.inner.left + box.inner.width} y1={y(t)} y2={y(t)} stroke={DATA_COLORS.grid} />
                  <text x={box.inner.left - 6} y={y(t) + 4} fontSize={11} textAnchor="end" fill="var(--color-text-muted)">
                    {formatNumber(t, 2)}
                  </text>
                </g>
              ))}
              {avg.f1.map((f, i) => {
                const x = box.inner.left + barWidth * (0.4 + i * 1.6);
                return (
                  <g key={i}>
                    <rect x={x} y={y(f)} width={barWidth} height={box.inner.top + box.inner.height - y(f)} fill={seriesColor(i + 3)} fillOpacity={0.8} />
                    {/* Name and size on two lines, so neighboring labels do not overlap on narrow screens. */}
                    <text x={x + barWidth / 2} y={box.inner.top + box.inner.height + 14} fontSize={11} textAnchor="middle" fill="var(--color-text)">
                      <tspan x={x + barWidth / 2}>{names[i] ?? i + 1}</tspan>
                      <tspan x={x + barWidth / 2} dy={13}>{`n = ${rowSums[i] ?? 0}`}</tspan>
                    </text>
                  </g>
                );
              })}
              {lines.map((l) => (
                <line key={l.label} x1={box.inner.left} x2={box.inner.left + box.inner.width} y1={y(l.value)} y2={y(l.value)} stroke={l.color} strokeWidth={2} strokeDasharray="6 4" />
              ))}
            </g>
          );
        }}
      </ChartSvg>
      <div className={styles.scroll}>
        <table className={styles.matrix} aria-label="Matriz de confusión de varias clases">
          <thead>
            <tr>
              <th scope="col">Real \ Predicción</th>
              {names.slice(0, k).map((name) => (
                <th key={name} scope="col">{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={i}>
                <th scope="row">{names[i] ?? i + 1}</th>
                {row.map((value, j) => (
                  <td key={j} className={i === j ? styles.correct : value > 0 ? styles.wrong : undefined}>
                    <span className={styles.cellValue}>{value}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </VizFrame>
  );
}
