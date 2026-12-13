import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { chiSquare } from '../../../lib/distributions/continuous.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { acf, whiteNoiseBand } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { Correlogram } from '../../shared/Correlogram.tsx';
import { simpleProcess } from './scenarios.ts';
import styles from './TimeSeriesDecomposer.module.css';

const ALPHA = 0.05;

type Variant = 'ljung-box' | 'box-pierce';

/** Term that lag k adds to each statistic. */
function term(variant: Variant, n: number, r: number, k: number): number {
  return variant === 'ljung-box' ? (n * (n + 2) * r * r) / (n - k) : n * r * r;
}

/**
 * Portmanteau tests built lag by lag: every bar of the correlogram adds its
 * term to Q, which grows in a bar next to the critical value of the
 * chi-square distribution with h degrees of freedom.
 */
export function PortmanteauView({
  title,
  variant: variant0,
  kind: kind0,
  phi: phi0,
  length: length0,
  lags: lags0,
  compare: compare0,
  given,
  seed: seed0,
}: {
  title: string;
  variant: Variant;
  kind: 'ruido' | 'ar1';
  phi: number;
  length: number;
  lags: number;
  compare: boolean;
  /** Sample autocorrelations of some residuals, used instead of a simulated series. */
  given?: readonly number[];
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'variante',
      label: 'Estadístico',
      options: [
        { value: 'ljung-box', label: 'Ljung-Box' },
        { value: 'box-pierce', label: 'Box-Pierce' },
      ],
      default: variant0,
    },
    ...(given
      ? []
      : ([
          {
            type: 'select',
            key: 'serie',
            label: 'Serie',
            options: [
              { value: 'ruido', label: 'Ruido blanco' },
              { value: 'ar1', label: 'AR(1)' },
            ],
            default: kind0,
          },
          {
            type: 'number',
            key: 'n',
            label: 'Número de datos',
            min: 20,
            max: 1000,
            step: 10,
            default: length0,
            symbol: 'n',
          },
          {
            type: 'number',
            key: 'phi',
            label: 'Coeficiente del AR(1)',
            min: -0.9,
            max: 0.9,
            step: 0.05,
            default: phi0,
            symbol: 'φ',
            digits: 2,
            shownWhen: { key: 'serie', values: ['ar1'] },
          },
          {
            type: 'number',
            key: 'h',
            label: 'Rezagos de la prueba',
            min: 1,
            max: 30,
            step: 1,
            default: lags0,
            symbol: 'h',
          },
        ] as ParameterDefinition[])),
    {
      type: 'toggle',
      key: 'comparar',
      label: 'Mostrar también el otro estadístico',
      default: compare0,
    },
  ];
  const parameters = useParameters(definitions);
  const variant = parameters.values.variante as Variant;
  const other: Variant = variant === 'ljung-box' ? 'box-pierce' : 'ljung-box';
  const kind = (parameters.values.serie as 'ruido' | 'ar1' | undefined) ?? kind0;
  const phi = given ? phi0 : Number(parameters.values.phi);
  const n = given ? length0 : Number(parameters.values.n);
  const h = given ? given.length : Math.min(Number(parameters.values.h), n - 2);
  const compare = Boolean(parameters.values.comparar);
  const seed = useSeed(seed0);
  const series = useMemo(
    () => (given ? [] : simpleProcess(kind, n, seed.seed, phi)),
    [given, kind, n, seed.seed, phi],
  );
  const rho = useMemo(() => (given ? [...given] : acf(series, h).slice(1)), [given, series, h]);
  const { index, playback } = useStepTimeline({
    count: h,
    rate: 2,
    resetKey: `${seed.seed}|${variant}|${kind}|${phi}|${n}|${h}`,
  });
  const terms = rho.map((r, i) => term(variant, n, r, i + 1));
  const otherTerms = rho.map((r, i) => term(other, n, r, i + 1));
  const q = terms.slice(0, index).reduce((a, b) => a + b, 0);
  const qOther = otherTerms.slice(0, index).reduce((a, b) => a + b, 0);
  const reference = chiSquare(h);
  const critical = reference.quantile(1 - ALPHA);
  const done = index >= h;
  const pValue = 1 - reference.cdf(q);
  const name = variant === 'ljung-box' ? 'Ljung-Box' : 'Box-Pierce';
  const otherName = other === 'ljung-box' ? 'Ljung-Box' : 'Box-Pierce';
  const g = (v: number) => formatNumber(v, 3);
  const lastR = rho[index - 1] ?? 0;
  const tex =
    index === 0
      ? variant === 'ljung-box'
        ? `Q = n(n+2)\\sum_{k=1}^{${h}} \\frac{r_k^2}{n-k}`
        : `Q_{BP} = n\\sum_{k=1}^{${h}} r_k^2`
      : variant === 'ljung-box'
        ? `Q \\mathrel{+}= ${n} \\times ${n + 2} \\times \\frac{(${g(lastR)})^2}{${n - index}} = ${g(terms[index - 1] ?? 0)}\\ \\Rightarrow\\ Q = ${g(q)}`
        : `Q_{BP} \\mathrel{+}= ${n}\\,(${g(lastR)})^2 = ${g(terms[index - 1] ?? 0)}\\ \\Rightarrow\\ Q_{BP} = ${g(q)}`;
  const verdict =
    q > critical ? 'se rechaza que sea ruido blanco' : 'no se rechaza que sea ruido blanco';
  const description =
    `Prueba de ${name} con n = ${n} y h = ${h}: ${index} de ${h} términos sumados, Q = ${g(q)}, ` +
    `valor crítico al 5 % ${g(critical)}${done ? `, valor p ${formatProbability(pValue)}; ${verdict}` : ''}.`;
  const maxQ = Math.max(
    critical * 1.5,
    terms.reduce((a, b) => a + b, 0) * 1.1,
    otherTerms.reduce((a, b) => a + b, 0) * 1.1,
  );

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={given ? undefined : seed}
      parameters={parameters}
      readouts={[
        { label: 'Términos sumados', value: `${index} de ${h}` },
        { label: `Estadístico de ${name}`, value: g(q), color: DATA_COLORS.primary },
        ...(compare
          ? [
              {
                label: `Estadístico de ${otherName}`,
                value: g(qOther),
                color: DATA_COLORS.tertiary,
              },
            ]
          : []),
        {
          label: `Valor crítico de ji cuadrada con ${h} g. l. al 5 %`,
          value: g(critical),
          color: DATA_COLORS.negative,
        },
        { label: 'Valor p', value: done ? formatProbability(pValue) : 'al terminar' },
        {
          label: 'Decisión al 5 %',
          value: done ? verdict : 'al terminar',
          color: DATA_COLORS.highlight,
        },
      ]}
      legend={[
        { label: 'Autocorrelación sumada', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Banda ±1.96/√n', color: DATA_COLORS.secondary, shape: 'square' },
        { label: 'Valor crítico', color: DATA_COLORS.negative, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Aporte de cada rezago al estadístico',
        columns: ['rezago', 'r_k', name, ...(compare ? [otherName] : [])],
        rows: rho.map((r, k) => [
          k + 1,
          g(r),
          g(terms[k] ?? 0),
          ...(compare ? [g(otherTerms[k] ?? 0)] : []),
        ]),
      }}
    >
      <FormulaLine tex={tex} />
      <Correlogram
        values={rho.map((r, k) => (k < index ? r : Number.NaN))}
        band={whiteNoiseBand(n)}
        label={`Correlograma de la serie, ${index} rezagos sumados`}
        highlight={index}
        domain={[
          -Math.max(0.3, ...rho.map(Math.abs)) * 1.1,
          Math.max(0.3, ...rho.map(Math.abs)) * 1.1,
        ]}
      />
      <p className={styles.panelTitle}>Estadístico acumulado frente al valor crítico</p>
      <ChartSvg
        label={description}
        aspect={0.16}
        minHeight={compare ? 120 : 90}
        maxHeight={compare ? 150 : 110}
        margins={{ left: 96, bottom: 40, top: 8 }}
      >
        {(box) => {
          const { left, top, width, height } = box.inner;
          const x = scaleLinear()
            .domain([0, maxQ])
            .range([left, left + width]);
          const rows = compare
            ? [
                { name, value: q, color: DATA_COLORS.primary },
                { name: otherName, value: qOther, color: DATA_COLORS.tertiary },
              ]
            : [{ name, value: q, color: DATA_COLORS.primary }];
          const rowHeight = height / rows.length;
          return (
            <>
              <Axis
                scale={x}
                orientation="bottom"
                position={top + height}
                ticks={5}
                label="valor del estadístico"
              />
              {rows.map((r, i) => (
                <g key={r.name}>
                  <rect
                    x={left}
                    y={top + i * rowHeight + 4}
                    width={Math.max(0, x(r.value) - left)}
                    height={rowHeight - 8}
                    fill={r.color}
                  />
                  <text
                    x={left - 6}
                    y={top + (i + 0.5) * rowHeight}
                    dy="0.35em"
                    textAnchor="end"
                    className={styles.chartLabel}
                  >
                    {r.name}
                  </text>
                </g>
              ))}
              <line
                x1={x(critical)}
                x2={x(critical)}
                y1={top}
                y2={top + height}
                stroke={DATA_COLORS.negative}
                strokeWidth={2.5}
              />
            </>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
