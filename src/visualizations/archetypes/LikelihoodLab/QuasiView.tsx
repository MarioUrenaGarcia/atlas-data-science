import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { pearsonDispersion } from '../../../lib/inference/robust.ts';
import { mean } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './LikelihoodLab.module.css';

const MAX_SAMPLES = 400;
const SHOWN = 40;
const STEPS_PER_SECOND = 6;
const Z95 = 1.96;

interface Interval {
  center: number;
  poisson: number;
  quasi: number;
  phi: number;
}

interface Sim {
  intervals: Interval[];
  coveredPoisson: number;
  coveredQuasi: number;
  phiTotal: number;
}

interface QuasiViewProps {
  title: string;
  lambda: number;
  n: number;
  dispersion: number;
  seed: SeedState;
}

/**
 * Counts whose variance is phi times the mean. The Poisson likelihood still
 * estimates the mean well, but its standard error assumes phi = 1; the
 * quasi-likelihood keeps the same estimating equation and multiplies the
 * variance by the Pearson estimate of phi. Repeated 95 % intervals show the
 * Poisson ones falling short and the quasi ones recovering the nominal level.
 */
export function QuasiView({ title, lambda, n: n0, dispersion: d0, seed }: QuasiViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'phi',
        label: 'Varianza entre media',
        symbol: 'φ',
        min: 1,
        max: 6,
        step: 0.5,
        default: d0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de cada muestra',
        symbol: 'n',
        min: 10,
        max: 200,
        step: 5,
        default: n0,
      },
    ],
    [d0, n0],
  );
  const parameters = useParameters(definitions);
  const phi = Number(parameters.values.phi);
  const n = Number(parameters.values.n);
  const [run, setRun] = useState(0);
  const runKey = `${phi}|${n}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    intervals: [],
    coveredPoisson: 0,
    coveredQuasi: 0,
    phiTotal: 0,
  }));
  // Gamma-mixed Poisson counts have mean lambda and variance phi times lambda.
  const shape = phi > 1 ? lambda / (phi - 1) : Number.POSITIVE_INFINITY;
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const fresh: Interval[] = [];
      let cp = prev.coveredPoisson;
      let cq = prev.coveredQuasi;
      let pt = prev.phiTotal;
      for (let k = 0; k < count && prev.intervals.length + fresh.length < MAX_SAMPLES; k += 1) {
        const counts = Array.from({ length: n }, () =>
          g.poisson(Number.isFinite(shape) ? g.gamma(shape, shape / lambda) : lambda),
        );
        const center = mean(counts);
        const phiHat = pearsonDispersion(counts);
        const poisson = Z95 * Math.sqrt(center / n);
        const quasi = Z95 * Math.sqrt((phiHat * center) / n);
        fresh.push({ center, poisson, quasi, phi: phiHat });
        if (Math.abs(center - lambda) <= poisson) cp += 1;
        if (Math.abs(center - lambda) <= quasi) cq += 1;
        pt += phiHat;
      }
      return {
        intervals: [...prev.intervals, ...fresh],
        coveredPoisson: cp,
        coveredQuasi: cq,
        phiTotal: pt,
      };
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.intervals.length >= MAX_SAMPLES,
  });
  const total = sim.intervals.length;
  const covP = total ? sim.coveredPoisson / total : Number.NaN;
  const covQ = total ? sim.coveredQuasi / total : Number.NaN;
  const phiMean = total ? sim.phiTotal / total : Number.NaN;
  const last = sim.intervals[total - 1];
  const recent = sim.intervals.slice(-SHOWN);
  const half = Z95 * Math.sqrt((phi * lambda) / n) * 2.2;
  const header = `\\hat{\\lambda} = \\bar{x}${last ? ` = ${formatNumber(last.center, 3)}` : ''},\\quad \\text{ee}_{\\text{Poisson}} = \\sqrt{\\bar{x}/n},\\quad \\text{ee}_{\\text{cuasi}} = \\sqrt{\\hat{\\phi}\\,\\bar{x}/n},\\quad \\hat{\\phi} = \\frac{1}{n - 1}\\sum \\frac{(x_i - \\bar{x})^2}{\\bar{x}}${last ? ` = ${formatNumber(last.phi, 2)}` : ''}`;
  const description =
    `Muestras de ${n} conteos con media ${formatNumber(lambda, 1)} y varianza ${formatNumber(phi, 1)} veces la media. ` +
    `Tras ${total} muestras, los intervalos de Poisson al 95 % cubrieron la media verdadera en ${formatNumber(100 * covP, 1)} % de los casos y los de cuasi-verosimilitud en ${formatNumber(100 * covQ, 1)} %; ` +
    `la dispersión estimada promedio es ${formatNumber(phiMean, 2)}.`;

  const column = (key: 'poisson' | 'quasi', label: string, color: string) => (
    <ChartSvg
      label={`${label}: las últimas ${recent.length} muestras, con la media verdadera ${formatNumber(lambda, 1)}.`}
      aspect={1}
      minHeight={240}
      maxHeight={380}
      margins={{ top: 12, right: 16, bottom: 46, left: 16 }}
    >
      {(box) => {
        const x = scaleLinear()
          .domain([lambda - half, lambda + half])
          .range([box.inner.left, box.inner.left + box.inner.width])
          .clamp(true);
        const rowH = box.inner.height / SHOWN;
        return (
          <g>
            <Axis
              scale={x}
              orientation="bottom"
              position={box.inner.top + box.inner.height}
              ticks={5}
              label={label}
            />
            <g aria-hidden="true">
              {recent.map((iv, i) => {
                const covered = Math.abs(iv.center - lambda) <= iv[key];
                const yy = box.inner.top + (i + 0.5) * rowH;
                return (
                  <line
                    key={i}
                    x1={x(iv.center - iv[key])}
                    x2={x(iv.center + iv[key])}
                    y1={yy}
                    y2={yy}
                    stroke={covered ? color : DATA_COLORS.negative}
                    strokeWidth={Math.max(1.5, rowH * 0.5)}
                  />
                );
              })}
              <line
                x1={x(lambda)}
                x2={x(lambda)}
                y1={box.inner.top}
                y2={box.inner.top + box.inner.height}
                stroke={DATA_COLORS.text}
                strokeWidth={2}
                strokeDasharray="5 3"
              />
            </g>
          </g>
        );
      }}
    </ChartSvg>
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Muestras', value: String(total) },
        {
          label: 'Cobertura de Poisson',
          value: `${formatNumber(100 * covP, 1)} %`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Cobertura de cuasi-verosimilitud',
          value: `${formatNumber(100 * covQ, 1)} %`,
          color: DATA_COLORS.tertiary,
        },
        { label: 'Dispersión estimada promedio', value: formatNumber(phiMean, 2) },
      ]}
      legend={[
        { label: 'Intervalo de Poisson que cubre', color: DATA_COLORS.secondary, shape: 'line' },
        { label: 'Intervalo cuasi que cubre', color: DATA_COLORS.tertiary, shape: 'line' },
        { label: 'Intervalo que no cubre', color: DATA_COLORS.negative, shape: 'line' },
        { label: 'Media verdadera', color: DATA_COLORS.text, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <div className={styles.pair}>
        {column('poisson', 'Intervalos de Poisson', DATA_COLORS.secondary)}
        {column('quasi', 'Intervalos de cuasi-verosimilitud', DATA_COLORS.tertiary)}
      </div>
    </VizFrame>
  );
}
