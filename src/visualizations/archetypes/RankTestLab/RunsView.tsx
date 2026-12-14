import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { countRuns, runsDistribution, runsTest } from '../../../lib/inference/nonparametric.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { NullChart } from './NullChart.tsx';
import styles from './RankTestLab.module.css';

const STEPS_PER_SECOND = 4;
const PER_ROW = 15;
const RAIN = DATA_COLORS.primary;
const DRY = DATA_COLORS.highlight;

interface RunsViewProps {
  title: string;
  n: number;
  persistence: number;
  seed: SeedState;
}

/**
 * Rainy (L) and dry (S) days in a row. Each day repeats the previous one with
 * probability `persistence`: 0.5 is a random sequence, larger values cluster
 * the days in long runs and smaller ones make them alternate.
 */
export function RunsView({ title, n: n0, persistence: p0, seed }: RunsViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Días observados',
        symbol: 'N',
        min: 10,
        max: 50,
        step: 1,
        default: n0,
      },
      {
        type: 'number',
        key: 'persistence',
        label: 'Probabilidad de repetir el clima del día anterior',
        symbol: 'q',
        min: 0.1,
        max: 0.9,
        step: 0.05,
        default: p0,
        digits: 2,
      },
    ],
    [n0, p0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const persistence = Number(parameters.values.persistence);

  const days = useMemo(() => {
    const g = new Random(seed.seed);
    const out: boolean[] = [g.uniform() < 0.5];
    for (let i = 1; i < n; i += 1) {
      const previous = out[i - 1] as boolean;
      out.push(g.uniform() < persistence ? previous : !previous);
    }
    return out;
  }, [seed.seed, n, persistence]);
  const result = runsTest(days);
  const law = useMemo(() => runsDistribution(result.n1, result.n2), [result.n1, result.n2]);
  const runStart = days.map((d, i) => i === 0 || d !== days[i - 1]);
  const runIndex: number[] = [];
  days.forEach((_, i) => runIndex.push((runIndex[i - 1] ?? -1) + (runStart[i] ? 1 : 0)));

  const { index: shown, playback } = useStepTimeline({
    count: n + 1,
    rate: STEPS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${persistence}`,
  });
  const seen = Math.min(shown, n);
  const finished = shown > n;
  const partialRuns = countRuns(days.slice(0, seen));
  const degenerate = result.n1 === 0 || result.n2 === 0;

  const header =
    shown === 0
      ? `R = \\text{número de rachas},\\quad \\mathbb{E}[R] = \\frac{2 n_1 n_2}{N} + 1`
      : !finished
        ? `\\text{día } ${seen}: ${days[seen - 1] ? '\\text{L}' : '\\text{S}'}${seen > 1 && runStart[seen - 1] ? '\\ \\text{(cambia: nueva racha)}' : ''},\\quad R = ${partialRuns}`
        : `R = ${result.statistic},\\quad \\mathbb{E}[R] = \\frac{2 \\cdot ${result.n1} \\cdot ${result.n2}}{${n}} + 1 = ${formatNumber(result.nullMean, 2)},\\quad p = ${degenerate ? '1' : formatNumber(result.pValue, 4)}`;
  const description =
    `${n} días con probabilidad ${formatNumber(persistence, 2)} de repetir el clima; ${seen} días revisados, ${partialRuns} rachas hasta ahora. ` +
    (finished
      ? `${result.n1} días con lluvia y ${result.n2} sin lluvia; ${result.statistic} rachas contra ${formatNumber(result.nullMean, 2)} esperadas; valor p exacto ${formatNumber(result.pValue, 4)}.`
      : '');

  const rows = Math.ceil(n / PER_ROW);
  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Días con lluvia n₁', value: String(result.n1), color: RAIN },
        { label: 'Días sin lluvia n₂', value: String(result.n2), color: DRY },
        { label: 'Rachas contadas R', value: String(partialRuns), color: DATA_COLORS.text },
        { label: 'Rachas esperadas al azar', value: formatNumber(result.nullMean, 2) },
        {
          label: 'Valor p exacto (dos colas)',
          value: finished ? formatNumber(result.pValue, 4) : 'pendiente',
          color: DATA_COLORS.negative,
        },
      ]}
      legend={[
        { label: 'Día con lluvia (L)', color: RAIN, shape: 'square' },
        { label: 'Día sin lluvia (S)', color: DRY, shape: 'square' },
        { label: 'Día que se revisa ahora', color: DATA_COLORS.text, shape: 'ring' },
      ]}
      description={description}
      dataTable={{
        caption: 'Sucesión de días y número de racha',
        columns: ['Día', 'Clima', 'Racha'],
        rows: days.map((d, i) => [i + 1, d ? 'lluvia' : 'sin lluvia', (runIndex[i] as number) + 1]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.04 + rows * 0.085}
        minHeight={30 + rows * 40}
        maxHeight={40 + rows * 60}
        margins={{ top: 8, right: 8, bottom: 8, left: 8 }}
      >
        {(box) => {
          const cell = Math.min(box.inner.width / PER_ROW, box.inner.height / rows / 1.35);
          const size = cell * 0.82;
          const left = box.inner.left + (box.inner.width - cell * PER_ROW) / 2;
          return (
            <g aria-hidden="true">
              {days.map((d, i) => {
                if (i >= seen) {
                  const cx = left + (i % PER_ROW) * cell;
                  const cy = box.inner.top + Math.floor(i / PER_ROW) * cell * 1.35;
                  return (
                    <rect
                      key={i}
                      x={cx}
                      y={cy}
                      width={size}
                      height={size}
                      rx={4}
                      fill="none"
                      stroke={DATA_COLORS.grid}
                    />
                  );
                }
                const cx = left + (i % PER_ROW) * cell;
                const cy = box.inner.top + Math.floor(i / PER_ROW) * cell * 1.35;
                const runParity = (runIndex[i] as number) % 2 === 0;
                return (
                  <g key={i}>
                    <rect
                      x={cx}
                      y={cy}
                      width={size}
                      height={size}
                      rx={4}
                      fill={d ? RAIN : DRY}
                      fillOpacity={0.55}
                      stroke={i === seen - 1 && !finished ? DATA_COLORS.text : 'none'}
                      strokeWidth={3}
                    />
                    <text
                      x={cx + size / 2}
                      y={cy + size / 2}
                      dy="0.35em"
                      textAnchor="middle"
                      className={styles.valueLabel}
                    >
                      {d ? 'L' : 'S'}
                    </text>
                    <line
                      x1={cx - (runStart[i] ? 0 : cell - size)}
                      x2={cx + size}
                      y1={cy + size + 5}
                      y2={cy + size + 5}
                      stroke={runParity ? DATA_COLORS.text : DATA_COLORS.muted}
                      strokeWidth={3}
                    />
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Cada cuadro es un día; la raya bajo los cuadros une los días de una misma racha (días
        seguidos con el mismo clima). Pocas rachas largas indican que el clima tiende a repetirse;
        demasiadas rachas cortas, que tiende a alternarse.
      </p>
      {!degenerate && (
        <NullChart
          law={{ kind: 'discrete', probabilities: law, mean: result.nullMean }}
          observed={finished ? result.statistic : null}
          xLabel={`R: número de rachas con n₁ = ${result.n1} y n₂ = ${result.n2}`}
          name="R"
          label={`Distribución exacta del número de rachas si el orden de los días fuera aleatorio`}
          note="Barras: probabilidad de cada número de rachas si todas las ordenaciones de los días fueran igualmente probables. En rojo, los valores al menos tan alejados de la media como el observado."
        />
      )}
    </VizFrame>
  );
}
