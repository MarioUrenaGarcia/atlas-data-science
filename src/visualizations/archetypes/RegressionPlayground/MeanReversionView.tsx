import { useCallback, useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const MEAN = 70;
const SD = 10;
const MAX_PAIRS = 600;
const PAIRS_PER_SECOND = 8;
const INITIAL_PAIRS = 200;
const QUICK = 100;
const f1 = (x: number) => formatNumber(x, 1);
const f2 = (x: number) => formatNumber(x, 2);

interface MeanReversionViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Regression toward the mean with two measurements on the same scale, a
 * first and a second score with the same mean and spread. The diagonal is
 * "the second score equals the first"; the regression line has slope r and
 * is flatter. Among those who scored highest the first time, the average
 * second score is closer to the mean, with no change in the people at all.
 */
export function MeanReversionView({ config, conceptId, title }: MeanReversionViewProps) {
  const names = config.nombres ?? { x: 'primera calificación (puntos)', y: 'segunda calificación (puntos)' };
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('r', 'Correlación entre las dos mediciones', 'r', 0, 1, 0.05, initial.r ?? 0.6, 2),
      num('corte', 'Corte del grupo más alto, en desviaciones', 'c', 0.5, 2.5, 0.1, initial.corte ?? 1.5, 1),
    ],
    [initial.r, initial.corte],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const r = Number(v.r);
  const cut = Number(v.corte);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback(
    (random: Random) => {
      const z1 = random.normal(0, 1);
      const z2 = r * z1 + Math.sqrt(1 - r * r) * random.normal(0, 1);
      return { x: MEAN + SD * z1, y: MEAN + SD * z2 };
    },
    [r],
  );
  const { samples, stepMany, playback } = useSamples(seed, `${r}`, draw, { max: MAX_PAIRS, rate: PAIRS_PER_SECOND, initial: INITIAL_PAIRS });
  const threshold = MEAN + cut * SD;
  const top = samples.filter((p) => p.x >= threshold);
  const topFirst = top.reduce((s, p) => s + p.x, 0) / Math.max(1, top.length);
  const topSecond = top.reduce((s, p) => s + p.y, 0) / Math.max(1, top.length);
  const predicted = MEAN + r * (topFirst - MEAN);
  const domain: [number, number] = [MEAN - 3.5 * SD, MEAN + 3.5 * SD];
  const description =
    `${samples.length} personas medidas dos veces con correlación ${f2(r)}. Las ${top.length} con primera calificación de al menos ${f1(threshold)} promediaron ${f1(topFirst)} la primera vez ` +
    `y ${f1(topSecond)} la segunda, más cerca de la media ${MEAN}; la recta de regresión predice ${f1(predicted)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK} onClick={() => stepMany(QUICK)} />}
      readouts={[
        { label: 'Personas medidas', value: String(samples.length) },
        { label: 'Grupo más alto en la primera medición', value: `${top.length} personas` },
        { label: 'Su promedio la primera vez', value: top.length ? f1(topFirst) : 'sin datos', color: DATA_COLORS.secondary },
        { label: 'Su promedio la segunda vez', value: top.length ? f1(topSecond) : 'sin datos', color: DATA_COLORS.tertiary },
        { label: 'Predicción de la recta', value: top.length ? f1(predicted) : 'sin datos' },
      ]}
      legend={[
        { label: 'Personas', color: DATA_COLORS.neutral, shape: 'circle' as const },
        { label: 'Grupo más alto en la primera medición', color: DATA_COLORS.secondary, shape: 'circle' as const },
        { label: 'Recta de regresión, pendiente r', color: DATA_COLORS.tertiary, shape: 'line' as const },
        { label: 'Diagonal: segunda igual a la primera', color: DATA_COLORS.muted, shape: 'dashed' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\hat{y} - ${MEAN} = r\\,(x - ${MEAN}),\\quad ${f2(r)} \\cdot (${f1(topFirst)} - ${MEAN}) + ${MEAN} = ${f1(predicted)},\\quad \\bar{y}_{\\text{grupo}} = ${f1(topSecond)}`}
      />
      <FunctionPlot
        xDomain={domain}
        yDomain={domain}
        aspect={0.9}
        maxHeight={520}
        xLabel={names.x}
        label={description}
        curves={[
          { f: (x) => x, color: DATA_COLORS.muted, width: 1.5, dashed: true },
          { f: (x) => MEAN + r * (x - MEAN), color: DATA_COLORS.tertiary, width: 2.5 },
        ]}
        background={({ x, y }) => (
          <rect aria-hidden="true" x={x(threshold)} y={y(domain[1])} width={x(domain[1]) - x(threshold)} height={y(domain[0]) - y(domain[1])} fill={DATA_COLORS.secondary} fillOpacity={0.07} />
        )}
        overlay={(scales) => <YAxisTitle box={scales.box} text={names.y} />}
      >
        {({ x, y }) => (
          <g aria-hidden="true">
            {samples.map((p, i) => (
              <circle key={i} cx={x(p.x)} cy={y(p.y)} r={2.8} fill={p.x >= threshold ? DATA_COLORS.secondary : DATA_COLORS.neutral} fillOpacity={p.x >= threshold ? 0.85 : 0.45} />
            ))}
            {top.length > 0 && (
              <g>
                <line x1={x(topFirst)} x2={x(topFirst)} y1={y(topFirst)} y2={y(topSecond)} stroke={DATA_COLORS.text} strokeWidth={2} strokeDasharray="4 3" />
                <circle cx={x(topFirst)} cy={y(topFirst)} r={6} fill="none" stroke={DATA_COLORS.secondary} strokeWidth={2.5} />
                <circle cx={x(topFirst)} cy={y(topSecond)} r={7} fill={DATA_COLORS.tertiary} stroke="var(--color-surface)" strokeWidth={2} />
              </g>
            )}
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
