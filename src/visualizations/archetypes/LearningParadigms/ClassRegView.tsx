import { useMemo } from 'react';
import { fitLogistic, logisticLoss, logisticProbability } from '../../../lib/ml/classifiers.ts';
import { fitPolynomial, meanSquaredError, predict } from '../../../lib/ml/regression.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { ParadigmsConfig } from './schema.ts';

const HOURS: [number, number] = [0, 10];
const PASS_MARK = 60;
const LOGISTIC_STEPS = 1500;
const LOGISTIC_RATE = 3;

interface ClassRegViewProps {
  config: ParadigmsConfig;
  conceptId: string;
  title: string;
}

/**
 * The same inputs, hours of study, with two kinds of target. As
 * regression the target is the exam score, a number, and the model is a
 * line with squared error. As classification the target is pass or fail,
 * a category, and the model gives the probability of passing with a
 * logistic curve. The query slider reads off each model's prediction.
 */
export function ClassRegView({ config, conceptId, title }: ClassRegViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select' as const,
        key: 'tarea',
        label: 'Tipo de tarea',
        options: [
          { value: 'regresion', label: 'Regresión: predecir la calificación' },
          { value: 'clasificacion', label: 'Clasificación: predecir si aprueba' },
        ],
        default: config.tarea ?? 'regresion',
      },
      num('consulta', 'Horas de estudio de un alumno nuevo', 'x', 0, 10, 0.1, initial.consulta ?? 5, 1),
      num('n', 'Alumnos observados', 'n', 10, 200, 5, initial.n ?? 40, 0),
      num('ruido', 'Variabilidad de la calificación', 'σ', 2, 20, 1, initial.ruido ?? 8, 0),
    ],
    [config.tarea, initial.consulta, initial.n, initial.ruido],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | string>;
  const task = v.tarea as 'regresion' | 'clasificacion';
  const query = Number(v.consulta);
  const n = Number(v.n);
  const sigma = Number(v.ruido);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const data = useMemo(() => {
    const random = new Random(seed.seed);
    return Array.from({ length: n }, () => {
      const hours = random.uniform(...HOURS);
      const score = Math.min(100, Math.max(0, 35 + 5 * hours + random.normal(0, sigma)));
      return { hours, score, pass: score >= PASS_MARK ? 1 : 0 };
    });
  }, [seed.seed, n, sigma]);
  const line = useMemo(
    () => fitPolynomial(data.map((d) => d.hours), data.map((d) => d.score), 1, HOURS),
    [data],
  );
  const logistic = useMemo(
    () => fitLogistic(data.map((d) => ({ x: d.hours / 10, y: 0, label: d.pass })), LOGISTIC_STEPS, LOGISTIC_RATE),
    [data],
  );
  const probability = (hours: number) => logisticProbability(logistic, { x: hours / 10, y: 0 });
  const scoreAt = (hours: number) => predict(line, hours);
  const mse = meanSquaredError(scoreAt, data.map((d) => d.hours), data.map((d) => d.score));
  const accuracy = data.filter((d) => (probability(d.hours) >= 0.5 ? 1 : 0) === d.pass).length / data.length;
  const logLoss = logisticLoss(logistic, data.map((d) => ({ x: d.hours / 10, y: 0, label: d.pass })));
  const slope = (scoreAt(10) - scoreAt(0)) / 10;
  const intercept = scoreAt(0);
  const boundary = -logistic.w[0] / logistic.w[1] * 10;
  const regression = task === 'regresion';
  const description = regression
    ? `Regresión con ${n} alumnos: calificación estimada ${formatNumber(intercept, 1)} + ${formatNumber(slope, 2)} por hora; para ${formatNumber(query, 1)} horas predice ${formatNumber(scoreAt(query), 1)} puntos. Error cuadrático medio ${formatNumber(mse, 1)}.`
    : `Clasificación con ${n} alumnos: la probabilidad estimada de aprobar con ${formatNumber(query, 1)} horas es ${formatProbability(probability(query))}, así que predice ${probability(query) >= 0.5 ? 'aprueba' : 'reprueba'}. Exactitud ${formatProbability(accuracy)}; la frontera está en ${formatNumber(boundary, 1)} horas.`;

  return (
    <VizFrame
      title={title}
      parameters={{ ...parameters, values: v }}
      seed={seed}
      readouts={
        regression
          ? [
              { label: 'Salida', value: 'un número (calificación)' },
              { label: 'Predicción para el alumno nuevo', value: `${formatNumber(scoreAt(query), 1)} puntos`, color: DATA_COLORS.secondary },
              { label: 'Pendiente estimada', value: `${formatNumber(slope, 2)} puntos por hora` },
              { label: 'Pérdida: error cuadrático medio', value: formatNumber(mse, 1) },
            ]
          : [
              { label: 'Salida', value: 'una categoría (aprueba o no)' },
              { label: 'P(aprobar) para el alumno nuevo', value: formatProbability(probability(query)), color: DATA_COLORS.secondary },
              { label: 'Clase predicha', value: probability(query) >= 0.5 ? 'aprueba' : 'reprueba' },
              { label: 'Frontera de decisión', value: `${formatNumber(boundary, 1)} horas` },
              { label: 'Exactitud / pérdida logarítmica', value: `${formatProbability(accuracy)} / ${formatNumber(logLoss, 3)}` },
            ]
      }
      legend={
        regression
          ? [
              { label: 'Calificación observada', color: DATA_COLORS.primary, shape: 'circle' as const },
              { label: 'Recta ajustada', color: DATA_COLORS.secondary, shape: 'line' as const },
              { label: `Calificación mínima aprobatoria (${PASS_MARK})`, color: DATA_COLORS.muted, shape: 'dashed' as const },
            ]
          : [
              { label: 'Aprobó (1) o reprobó (0)', color: DATA_COLORS.primary, shape: 'circle' as const },
              { label: 'Probabilidad de aprobar', color: DATA_COLORS.secondary, shape: 'line' as const },
              { label: 'Umbral 0.5', color: DATA_COLORS.muted, shape: 'dashed' as const },
            ]
      }
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={
          regression
            ? `\\hat y = ${formatNumber(intercept, 1)} + ${formatNumber(slope, 2)}\\,x,\\quad \\hat y(${formatNumber(query, 1)}) = ${formatNumber(scoreAt(query), 1)},\\quad \\text{ECM} = ${formatNumber(mse, 1)}`
            : `\\hat P(Y = 1 \\mid x) = \\frac{1}{1 + e^{-(${formatNumber(logistic.w[0], 2)} + ${formatNumber(logistic.w[1] / 10, 2)}x)}},\\quad \\hat P(Y = 1 \\mid ${formatNumber(query, 1)}) = ${formatNumber(probability(query), 3)}`
        }
      />
      <FunctionPlot
        xDomain={HOURS}
        yDomain={regression ? [0, 100] : [-0.1, 1.1]}
        xLabel="horas de estudio"
        label={description}
        curves={
          regression
            ? [
                { f: () => PASS_MARK, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
                { f: scoreAt, color: DATA_COLORS.secondary, width: 2.5 },
              ]
            : [
                { f: () => 0.5, color: DATA_COLORS.muted, dashed: true, width: 1.2 },
                { f: probability, color: DATA_COLORS.secondary, width: 2.5 },
              ]
        }
      >
        {({ x, y, box }) => (
          <g aria-hidden="true">
            {data.map((d, i) => (
              <circle
                key={i}
                cx={x(d.hours)}
                cy={y(regression ? d.score : d.pass + (((i * 37) % 11) - 5) * 0.006)}
                r={3.5}
                fill={DATA_COLORS.primary}
                fillOpacity={0.75}
              />
            ))}
            <line x1={x(query)} x2={x(query)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.text} strokeDasharray="4 3" />
            <circle cx={x(query)} cy={y(regression ? scoreAt(query) : probability(query))} r={6.5} fill={DATA_COLORS.secondary} stroke="var(--color-surface)" strokeWidth={2} />
          </g>
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
