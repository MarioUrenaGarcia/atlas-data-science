import { scaleLinear } from 'd3-scale';
import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { locationEstimate, scaleEstimate } from '../../../lib/inference/robustness.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import type { SeedState } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './RobustnessLab.module.css';
import {
  drawPackages,
  LOCATION_ESTIMATORS,
  PACKAGE_MEAN,
  PACKAGE_SD,
  SCALE_ESTIMATORS,
} from './shared.ts';

const STEPS = 20;
const MAX_FRACTION = 0.5;

interface ContaminationViewProps {
  title: string;
  n: number;
  shift: number;
  scale: boolean;
  seed: SeedState;
}

/**
 * Package weights where an increasing share is replaced by a mislabeled
 * value. The lower chart follows each estimator as the contamination grows:
 * the mean moves at once, the 10 % trimmed mean breaks past 10 % and the
 * median, Huber and the bisquare hold until close to one half.
 */
export function ContaminationView({
  title,
  n: n0,
  shift: d0,
  scale: s0,
  seed,
}: ContaminationViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'n',
        label: 'Paquetes',
        symbol: 'n',
        min: 10,
        max: 100,
        step: 2,
        default: n0,
      },
      {
        type: 'number',
        key: 'shift',
        label: 'Error de captura de los contaminados',
        symbol: 'Δ',
        unit: 'kg',
        min: 2,
        max: 40,
        step: 1,
        default: d0,
      },
      { type: 'toggle', key: 'scale', label: 'Comparar estimadores de escala', default: s0 },
    ],
    [n0, d0, s0],
  );
  const parameters = useParameters(definitions);
  const n = Number(parameters.values.n);
  const shift = Number(parameters.values.shift);
  const scaleMode = Boolean(parameters.values.scale);

  const clean = useMemo(() => drawPackages(new Random(seed.seed), n), [seed.seed, n]);
  // Contaminated values are spread a little so the estimators do not see one repeated number.
  const bad = useMemo(() => {
    const g = new Random(seed.seed + 1);
    return clean.map(() => Math.round((PACKAGE_MEAN + shift + g.normal(0, 0.3)) * 1000) / 1000);
  }, [seed.seed, clean, shift]);
  const series = scaleMode ? SCALE_ESTIMATORS : LOCATION_ESTIMATORS;
  const paths = useMemo(() => {
    return Array.from({ length: STEPS + 1 }, (_, s) => {
      const m = Math.round((s / STEPS) * MAX_FRACTION * n);
      const data = clean.map((v, i) => (i < m ? (bad[i] as number) : v));
      return {
        fraction: m / n,
        m,
        data,
        values: series.map((e) =>
          scaleMode
            ? scaleEstimate(e.id as Parameters<typeof scaleEstimate>[0], data)
            : locationEstimate(e.id as Parameters<typeof locationEstimate>[0], data),
        ),
      };
    });
  }, [clean, bad, n, series, scaleMode]);

  const { index: shown, playback } = useStepTimeline({
    count: STEPS,
    rate: 2,
    resetKey: `${seed.seed}|${n}|${shift}|${scaleMode}`,
  });
  const current = paths[shown] as (typeof paths)[number];
  const target = scaleMode ? PACKAGE_SD : PACKAGE_MEAN;
  const header =
    `\\varepsilon = \\frac{${current.m}}{${n}} = ${formatNumber(current.fraction, 3)}:\\quad ` +
    series.map((e, k) => `${e.tex} = ${formatNumber(current.values[k] as number, 2)}`).join(',\\ ');
  const description =
    `${n} paquetes con ${current.m} pesos contaminados (${formatNumber(100 * current.fraction, 1)} %), desplazados ${shift} kg. ` +
    series.map((e, k) => `${e.label}: ${formatNumber(current.values[k] as number, 3)}`).join('; ') +
    '.';

  const allValues = paths.flatMap((p) => p.values);
  const yMax = Math.max(target * 1.2, ...allValues) * 1.05;
  const yMin = scaleMode ? 0 : Math.min(PACKAGE_MEAN - 2, ...allValues);
  const dataLo = Math.min(...clean) - 0.5;
  const dataHi = PACKAGE_MEAN + shift + 1.5;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Fracción contaminada ε',
          value: `${current.m} de ${n} (${formatNumber(100 * current.fraction, 1)} %)`,
        },
        ...series.map((e, k) => ({
          label: e.label,
          value: `${formatNumber(current.values[k] as number, 3)} kg`,
          color: e.color,
        })),
        {
          label: scaleMode ? 'Desviación real de los paquetes' : 'Peso medio real',
          value: `${formatNumber(target, 2)} kg`,
        },
      ]}
      legend={[
        { label: 'Peso correcto', color: DATA_COLORS.neutral, shape: 'circle' },
        { label: 'Peso con error de captura', color: DATA_COLORS.highlight, shape: 'circle' },
        ...series.map((e) => ({ label: e.label, color: e.color, shape: 'line' as const })),
      ]}
      description={description}
      dataTable={{
        caption: scaleMode
          ? 'Estimadores de escala según la contaminación'
          : 'Estimadores de posición según la contaminación',
        columns: ['Contaminación', ...series.map((e) => e.label)],
        rows: paths.map((p) => [
          `${formatNumber(100 * p.fraction, 1)} %`,
          ...p.values.map((v) => formatNumber(v, 3)),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label="Pesos de los paquetes"
        aspect={0.16}
        minHeight={90}
        maxHeight={120}
        margins={{ top: 10, right: 16, bottom: 40, left: 60 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([dataLo, dataHi])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const bottom = box.inner.top + box.inner.height;
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={6}
                label="Peso registrado (kg)"
              />
              <g aria-hidden="true">
                {current.data.map((v, i) => (
                  <circle
                    key={i}
                    cx={x(v)}
                    cy={bottom - 10 - (i % 4) * 6}
                    r={4}
                    fill={i < current.m ? DATA_COLORS.highlight : DATA_COLORS.neutral}
                    opacity={0.8}
                  />
                ))}
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <ChartSvg
        label="Estimadores contra la fracción contaminada"
        aspect={0.55}
        minHeight={240}
        maxHeight={380}
        margins={{ top: 12, right: 16, bottom: 46, left: 60 }}
      >
        {(box) => {
          const bottom = box.inner.top + box.inner.height;
          const x = scaleLinear()
            .domain([0, MAX_FRACTION])
            .range([box.inner.left, box.inner.left + box.inner.width]);
          const y = scaleLinear().domain([yMin, yMax]).range([bottom, box.inner.top]);
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={scaleMode ? 'Escala estimada (kg)' : 'Posición estimada (kg)'}
              />
              <Axis
                scale={x}
                orientation="bottom"
                position={bottom}
                ticks={5}
                format={(v) => `${formatNumber(100 * v, 0)} %`}
                label="Fracción contaminada ε"
              />
              <g aria-hidden="true">
                <line
                  x1={box.inner.left}
                  x2={box.inner.left + box.inner.width}
                  y1={y(target)}
                  y2={y(target)}
                  stroke={DATA_COLORS.text}
                  strokeDasharray="5 4"
                />
                {series.map((e, k) => (
                  <polyline
                    key={e.id}
                    points={paths
                      .slice(0, shown + 1)
                      .map((p) => `${x(p.fraction)},${y(p.values[k] as number)}`)
                      .join(' ')}
                    fill="none"
                    stroke={e.color}
                    strokeWidth={2.5}
                  />
                ))}
                <line
                  x1={x(current.fraction)}
                  x2={x(current.fraction)}
                  y1={box.inner.top}
                  y2={bottom}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="3 3"
                />
              </g>
            </g>
          );
        }}
      </ChartSvg>
      <p className={styles.note}>
        Arriba, los pesos registrados; los ámbar tienen un error de captura de {shift} kg. Abajo, el
        valor de cada estimador conforme crece la fracción de datos contaminados; la línea punteada
        es el valor real. Un estimador se rompe cuando su curva se dispara hacia los datos erróneos.
      </p>
    </VizFrame>
  );
}
