import { useMemo } from 'react';
import { normal } from '../../../lib/distributions/continuous.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { influence, jarqueBera, normalQQ } from '../../../lib/regression/diagnostics.ts';
import { designMatrix, ols } from '../../../lib/regression/linear.ts';
import { histogram } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { RegressionConfig } from './schema.ts';
import { drawError, type ErrorKind } from './simulations.ts';
import { YAxisTitle } from './YAxisTitle.tsx';

const START = 10;
const POINTS_PER_SECOND = 20;
const SIGMA = 1.5;
const X_RANGE: [number, number] = [0, 10];
const BINS = 16;
const Z_LIMIT = 4.5;
const STANDARD = normal(0, 1);
const f2 = (x: number) => formatNumber(x, 2);
const fp = (p: number) => (p < 0.0001 ? '< 0.0001' : formatNumber(p, 4));

const KIND_LABELS: Record<ErrorKind, string> = {
  normal: 'normal',
  'colas-pesadas': 'colas pesadas (t con 3 gl)',
  asimetrica: 'asimétrica (exponencial)',
  uniforme: 'uniforme',
};

interface NormalityViewProps {
  config: RegressionConfig;
  conceptId: string;
  title: string;
}

/**
 * Normality of the residuals. The errors come from a chosen distribution
 * with variance 1; the left chart is the histogram of the standardized
 * residuals against the standard normal density, and the right one the
 * normal QQ plot, where normal residuals fall on the diagonal, heavy tails
 * bend the ends away from it and skewness curves the whole cloud. The
 * readouts give the skewness, the excess kurtosis and the Jarque-Bera test.
 */
export function NormalityView({ config, conceptId, title }: NormalityViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'errores',
        label: 'Distribución de los errores',
        options: (Object.keys(KIND_LABELS) as ErrorKind[]).map((value) => ({ value, label: KIND_LABELS[value] })),
        default: config.errores ?? 'asimetrica',
      },
      num('n', 'Número de observaciones', 'n', 20, 500, 1, initial.n ?? 100, 0),
    ],
    [config.errores, initial.n],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const kind = v.errores as ErrorKind;
  const n = Number(v.n);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const all = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () => {
      const x = random.uniform(...X_RANGE);
      return { x, y: 10 + 2 * x + SIGMA * drawError(random, kind) };
    });
  }, [seed.seed, n, kind]);
  const { index, playback } = useStepTimeline({
    count: n - START,
    rate: POINTS_PER_SECOND,
    resetKey: `${seed.seed}|${n}|${kind}`,
    autoplay: false,
    startAtEnd: true,
  });
  const data = all.slice(0, START + index);
  const x = designMatrix([data.map((p) => p.x)]);
  const fit = ols(x, data.map((p) => p.y));
  const standardized = fit ? influence(x, fit).standardized : [];
  const test = jarqueBera(fit?.residuals ?? []);
  const qq = normalQQ(standardized, (p) => STANDARD.quantile(p));
  const bins = histogram(standardized.map((z) => Math.max(-Z_LIMIT, Math.min(Z_LIMIT, z))), BINS, [-Z_LIMIT, Z_LIMIT]);
  const binWidth = (2 * Z_LIMIT) / BINS;
  const densities = bins.map((bin) => ({ x0: bin.x0, x1: bin.x1, density: bin.count / Math.max(1, data.length * binWidth) }));
  const top = Math.max(0.45, ...densities.map((d) => d.density)) * 1.1;
  const qqLimit = Math.max(3, ...qq.map((q) => Math.max(Math.abs(q.sample), Math.abs(q.theoretical)))) * 1.05;
  const description =
    `${data.length} residuos con errores ${KIND_LABELS[kind]}. Asimetría ${f2(test.skewness)}, curtosis en exceso ${f2(test.excessKurtosis)}. ` +
    `Jarque-Bera ${f2(test.statistic)} con valor p ${fp(test.pValue)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Observaciones', value: `${data.length} de ${n}` },
        { label: 'Asimetría', value: f2(test.skewness), color: DATA_COLORS.secondary },
        { label: 'Curtosis en exceso', value: f2(test.excessKurtosis), color: DATA_COLORS.tertiary },
        { label: 'Jarque-Bera (gl 2)', value: `${f2(test.statistic)}, p ${fp(test.pValue)}` },
      ]}
      legend={[
        { label: 'Residuos estandarizados', color: DATA_COLORS.primary },
        { label: 'Normal estándar', color: DATA_COLORS.secondary, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine tex={`\\text{JB} = \\frac{n}{6}\\Big(S^2 + \\frac{K^2}{4}\\Big) = \\frac{${data.length}}{6}\\Big(${f2(test.skewness)}^2 + \\frac{${f2(test.excessKurtosis)}^2}{4}\\Big) = ${f2(test.statistic)}`} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.5rem', width: '100%' }}>
        <FunctionPlot
          xDomain={[-Z_LIMIT, Z_LIMIT]}
          yDomain={[0, top]}
          aspect={0.75}
          xLabel="residuo estandarizado"
          label={`Histograma de los residuos estandarizados. ${description}`}
          curves={[{ f: (z) => STANDARD.pdf(z), color: DATA_COLORS.secondary, width: 2 }]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="densidad" />}
        >
          {({ x: sx, y: sy }) => (
            <g aria-hidden="true">
              {densities.map((d) => (
                <rect key={d.x0} x={sx(d.x0) + 0.5} y={sy(d.density)} width={Math.max(0, sx(d.x1) - sx(d.x0) - 1)} height={sy(0) - sy(d.density)} fill={DATA_COLORS.primary} fillOpacity={0.55} />
              ))}
            </g>
          )}
        </FunctionPlot>
        <FunctionPlot
          xDomain={[-qqLimit, qqLimit]}
          yDomain={[-qqLimit, qqLimit]}
          aspect={0.75}
          xLabel="cuantil normal teórico"
          label="Gráfico cuantil-cuantil normal de los residuos estandarizados"
          curves={[{ f: (z) => z, color: DATA_COLORS.secondary, width: 1.5 }]}
          overlay={(scales) => <YAxisTitle box={scales.box} text="residuo ordenado" />}
        >
          {({ x: sx, y: sy }) => (
            <g aria-hidden="true">
              {qq.map((q, i) => (
                <circle key={i} cx={sx(q.theoretical)} cy={sy(q.sample)} r={2.6} fill={DATA_COLORS.primary} fillOpacity={0.75} />
              ))}
            </g>
          )}
        </FunctionPlot>
      </div>
    </VizFrame>
  );
}
