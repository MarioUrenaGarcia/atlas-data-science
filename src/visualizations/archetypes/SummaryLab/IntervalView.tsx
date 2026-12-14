import { useMemo } from 'react';
import { sampleQuantile } from '../../../lib/bayes/summaries.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { areaPoints, centralInterval, densityTop, f3 } from '../ConjugateLab/shared.ts';
import type { SummaryLabConfig } from './schema.ts';
import { familyTex, familyText, plotRange, posteriorOf } from './shared.ts';
import styles from './SummaryLab.module.css';

const BATCH = 50;
const BATCHES = 40;
const BINS = 40;
const RATE = 4;

/**
 * A credible interval is a statement of posterior probability. Draws from
 * the posterior accumulate in a histogram; the share of draws inside the
 * exact equal-tailed interval approaches the chosen level, and the sample
 * quantiles approach its ends.
 */
export function IntervalView({
  title,
  config,
  conceptId,
}: {
  title: string;
  config: SummaryLabConfig;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'nivel',
        label: 'Nivel de credibilidad',
        symbol: '1 - α',
        min: 0.5,
        max: 0.99,
        step: 0.01,
        digits: 2,
        default: config.nivel ?? 0.95,
      },
    ],
    [config.nivel],
  );
  const parameters = useParameters(definitions);
  const level = (parameters.values.nivel as number | undefined) ?? 0.95;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const d = useMemo(() => posteriorOf(config), [config]);
  const range = useMemo(() => plotRange(config, d), [config, d]);
  const draws = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: BATCH * BATCHES }, () => d.sample(random));
  }, [d, seed.seed]);
  const { index, playback } = useStepTimeline({
    count: BATCHES,
    rate: RATE,
    labels: Array.from({ length: BATCHES + 1 }, (_, i) => `${i * BATCH} extracciones`),
    resetKey: `${JSON.stringify(config)}|${seed.seed}`,
  });
  const m = index * BATCH;
  const seen = useMemo(() => draws.slice(0, m), [draws, m]);
  const tail = (1 - level) / 2;
  const [lo, hi] = useMemo(() => {
    const dist = posteriorOf(config);
    return [dist.quantile(tail), dist.quantile(1 - tail)];
  }, [config, tail]);
  const sorted = useMemo(() => [...seen].sort((a, b) => a - b), [seen]);
  const sampleLo = m > 0 ? sampleQuantile(sorted, tail) : null;
  const sampleHi = m > 0 ? sampleQuantile(sorted, 1 - tail) : null;
  const inside = seen.filter((x) => x >= lo && x <= hi).length;
  const width = (range[1] - range[0]) / BINS;
  const counts = Array.from({ length: BINS }, () => 0);
  for (const x of seen) {
    const bin = Math.floor((x - range[0]) / width);
    if (bin >= 0 && bin < BINS) counts[bin] = (counts[bin] ?? 0) + 1;
  }
  const yTop = Math.max(
    densityTop([(x) => d.pdf(x)], [range[0] + width / 4, range[1]]),
    ...counts.map((c) => (m > 0 ? c / (m * width) : 0)),
  );
  const central95 = centralInterval(d);

  const description =
    `Posterior ${familyText(config)}; intervalo creíble central al ${Math.round(level * 100)} %: de ${f3(lo)} a ${f3(hi)}. ` +
    `Con ${m} extracciones, ${m > 0 ? `${inside} caen dentro (${f3(inside / m)})` : 'aún no hay extracciones'}` +
    (sampleLo !== null && sampleHi !== null
      ? ` y los cuantiles muestrales son ${f3(sampleLo)} y ${f3(sampleHi)}.`
      : '.');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: { nivel: level } }}
      readouts={[
        {
          label: 'Intervalo exacto',
          value: `[${f3(lo)}, ${f3(hi)}]`,
          color: DATA_COLORS.secondary,
        },
        { label: 'Extracciones', value: String(m) },
        {
          label: 'Fracción dentro',
          value: m > 0 ? f3(inside / m) : 'sin datos',
          color: DATA_COLORS.primary,
        },
        {
          label: 'Cuantiles muestrales',
          value:
            sampleLo !== null && sampleHi !== null
              ? `[${f3(sampleLo)}, ${f3(sampleHi)}]`
              : 'sin datos',
          color: DATA_COLORS.highlight,
        },
        { label: 'Media posterior', value: f3(d.mean) },
      ]}
      legend={[
        { label: 'Densidad posterior', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Intervalo creíble central', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Histograma de extracciones', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Cuantiles de las extracciones', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Histograma de las extracciones',
        columns: ['desde', 'hasta', 'conteo'],
        rows: counts.map((c, i) => [
          f3(range[0] + i * width),
          f3(range[0] + (i + 1) * width),
          String(c),
        ]),
      }}
    >
      <FormulaLine
        tex={`P\\big(${f3(lo)} \\le \\theta \\le ${f3(hi)} \\mid x\\big) = ${level.toFixed(2)}\\quad \\text{con } \\theta \\mid x \\sim ${familyTex(config)}`}
      />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <FunctionPlot
        label={description}
        xDomain={range}
        yDomain={[0, yTop * 1.05]}
        xLabel={config.eje}
        curves={[{ f: (x: number) => d.pdf(x), color: DATA_COLORS.secondary, width: 3 }]}
        background={({ x, y }) => (
          <g aria-hidden="true">
            <polygon
              points={areaPoints((v) => d.pdf(v), lo, hi)
                .map((p) => `${x(p.x)},${y(p.y)}`)
                .join(' ')}
              fill={DATA_COLORS.secondary}
              opacity={0.16}
            />
            {counts.map((c, i) =>
              c === 0 ? null : (
                <rect
                  key={i}
                  x={x(range[0] + i * width) + 0.5}
                  width={Math.max(0, x(range[0] + width) - x(range[0]) - 1)}
                  y={y(c / (m * width))}
                  height={y(0) - y(c / (m * width))}
                  fill={DATA_COLORS.primary}
                  opacity={0.45}
                />
              ),
            )}
          </g>
        )}
      >
        {({ x, y, box }) =>
          sampleLo !== null && sampleHi !== null ? (
            <g aria-hidden="true">
              {[sampleLo, sampleHi].map((q) => (
                <line
                  key={q}
                  x1={x(q)}
                  x2={x(q)}
                  y1={box.inner.top}
                  y2={y(0)}
                  stroke={DATA_COLORS.highlight}
                  strokeWidth={2}
                />
              ))}
            </g>
          ) : null
        }
      </FunctionPlot>
      <p className={styles.caption}>
        Densidad posterior (área 1) e histograma de extracciones en la misma escala. La zona
        sombreada es el intervalo exacto; las líneas ámbar, los cuantiles de las extracciones.
        Intervalo al 95 %: [{f3(central95[0])}, {f3(central95[1])}].
      </p>
    </VizFrame>
  );
}
