import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { betaBinomialLogEvidence } from '../../../lib/bayes/conjugate.ts';
import { beta } from '../../../lib/distributions/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { Bars } from '../../core/svg/Bars.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { DensityChart } from './DensityChart.tsx';
import styles from './PosteriorExplorer.module.css';
import type { PosteriorExplorerConfig } from './schema.ts';
import {
  betaText,
  binomialLikelihood,
  densityLimit,
  f3,
  fShape,
  GRID,
  type BetaState,
} from './shared.ts';

interface EvidenceViewProps {
  title: string;
  config: PosteriorExplorerConfig;
}

const SHAPE_MAX = 200;
/** Beyond this many trials the bars of the prior predictive become too thin to read. */
const MAX_EVIDENCE_TRIALS = 40;
const BARS_PER_SECOND = 2;
const f4 = (value: number) => formatNumber(value, 4);

/**
 * The evidence as the prior predictive probability of the observed data. The
 * bars are built one outcome at a time: the bar for j successes is the area
 * under prior(p) times the binomial likelihood of j, drawn on the right. The
 * bar of the observed outcome is the evidence.
 */
export function EvidenceView({ title, config }: EvidenceViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'a',
        label: 'Parámetro a del prior',
        symbol: 'a',
        min: 0.5,
        max: SHAPE_MAX,
        step: 0.5,
        digits: 1,
        default: config.a,
      },
      {
        type: 'number',
        key: 'b',
        label: 'Parámetro b del prior',
        symbol: 'b',
        min: 0.5,
        max: SHAPE_MAX,
        step: 0.5,
        digits: 1,
        default: config.b,
      },
      {
        type: 'number',
        key: 'ensayos',
        label: 'Ensayos',
        symbol: 'n',
        min: 1,
        max: MAX_EVIDENCE_TRIALS,
        step: 1,
        digits: 0,
        default: Math.min(MAX_EVIDENCE_TRIALS, Math.max(1, config.ensayos ?? 10)),
      },
      {
        type: 'number',
        key: 'exitos',
        label: 'Éxitos observados',
        symbol: 'x',
        min: 0,
        max: MAX_EVIDENCE_TRIALS,
        step: 1,
        digits: 0,
        default: Math.min(MAX_EVIDENCE_TRIALS, config.exitos ?? 0),
      },
    ],
    [config.a, config.b, config.ensayos, config.exitos],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number>;
  const prior: BetaState = { a: values.a ?? config.a, b: values.b ?? config.b };
  const n = Math.round(values.ensayos ?? 1);
  const x = Math.min(Math.round(values.exitos ?? 0), n);

  const predictive = useMemo(
    () =>
      Array.from({ length: n + 1 }, (_, j) =>
        Math.exp(betaBinomialLogEvidence({ a: prior.a, b: prior.b }, j, n)),
      ),
    [prior.a, prior.b, n],
  );
  const { index, playback } = useStepTimeline({
    count: n + 1,
    rate: BARS_PER_SECOND,
    resetKey: `${prior.a}|${prior.b}|${n}|${x}`,
  });
  const built = index;
  const finished = built > n;
  // Outcome whose area is drawn on the right: the one being built, or the observed one.
  const current = built === 0 || finished ? x : built - 1;
  const evidence = predictive[x] ?? 0;
  const currentValue = predictive[current] ?? 0;
  const accumulated = predictive.slice(0, built).reduce((sum, value) => sum + value, 0);

  const priorDensity = useMemo(() => beta(prior.a, prior.b), [prior.a, prior.b]);
  const priorPoints = useMemo(
    () => GRID.map((p) => ({ x: p, y: priorDensity.pdf(p) })),
    [priorDensity],
  );
  const productPoints = useMemo(
    () => GRID.map((p) => ({ x: p, y: priorDensity.pdf(p) * binomialLikelihood(p, current, n) })),
    [priorDensity, current, n],
  );
  const yMax = densityLimit([priorPoints]);

  const header = `p(x = ${current}) = \\tbinom{${n}}{${current}} \\frac{B(${fShape(prior.a + current)},\\ ${fShape(prior.b + n - current)})}{B(${fShape(prior.a)},\\ ${fShape(prior.b)})} = ${f4(currentValue)}`;
  const description =
    `Prior ${betaText(prior)} y ${n} ensayos. Predictiva previa construida hasta ${Math.min(built, n + 1)} de ${n + 1} resultados. ` +
    `Evidencia de ${x} éxitos: ${f4(evidence)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values }}
      readouts={[
        { label: 'Resultado dibujado', value: `${current} éxitos` },
        { label: `p(x = ${current})`, value: f4(currentValue), color: DATA_COLORS.primary },
        { label: `Evidencia de x = ${x}`, value: f4(evidence), color: DATA_COLORS.highlight },
        { label: 'Suma de barras', value: f3(accumulated) },
      ]}
      legend={[
        { label: 'Predictiva previa', color: DATA_COLORS.primary },
        { label: 'Resultado observado', color: DATA_COLORS.highlight },
        { label: 'Prior', color: DATA_COLORS.neutral, shape: 'dashed' },
        { label: 'Prior por verosimilitud', color: DATA_COLORS.secondary, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Distribución predictiva previa del número de éxitos',
        columns: ['éxitos', 'probabilidad'],
        rows: predictive.map((value, j) => [j, f4(value)]),
      }}
    >
      <FormulaLine tex={header} />
      {config.contexto && <p className={styles.caption}>{config.contexto}</p>}
      <div className={styles.panels}>
        <ChartSvg label={description} aspect={0.75} minHeight={220} maxHeight={320}>
          {(box) => {
            const xs = scaleLinear()
              .domain([-0.5, n + 0.5])
              .range([box.inner.left, box.inner.left + box.inner.width]);
            const top = Math.max(...predictive) * 1.15;
            const ys = scaleLinear()
              .domain([0, top])
              .range([box.inner.top + box.inner.height, box.inner.top]);
            return (
              <>
                <Axis
                  scale={ys}
                  orientation="left"
                  position={box.inner.left}
                  gridLength={box.inner.width}
                  ticks={4}
                  label="probabilidad"
                />
                <Axis
                  scale={xs}
                  orientation="bottom"
                  position={box.inner.top + box.inner.height}
                  ticks={Math.min(n + 1, 8)}
                  label="éxitos"
                  format={(value) => formatNumber(value, 0)}
                />
                <Bars
                  bars={predictive.map((value, j) => ({
                    x0: j - 0.4,
                    x1: j + 0.4,
                    value: j < built ? value : 0,
                    color:
                      j === x && finished
                        ? DATA_COLORS.highlight
                        : j === current && !finished
                          ? DATA_COLORS.secondary
                          : undefined,
                  }))}
                  xScale={xs}
                  yScale={ys}
                  color={DATA_COLORS.primary}
                  gap={0}
                />
              </>
            );
          }}
        </ChartSvg>
        <DensityChart
          label={description}
          curves={[
            { key: 'prior', points: priorPoints, color: DATA_COLORS.neutral, dashed: true },
            {
              key: 'producto',
              points: productPoints,
              color: DATA_COLORS.secondary,
              fill: true,
            },
          ]}
          yMax={yMax}
        />
      </div>
      <p className={styles.caption}>
        Cada barra es el área bajo el prior multiplicado por la verosimilitud de ese resultado
        (derecha, relleno). Las barras suman 1, así que un prior que reparte su predicción entre
        muchos resultados asigna poca probabilidad a cada uno.
      </p>
    </VizFrame>
  );
}
