import { useCallback, useMemo } from 'react';
import { thresholdTrial } from '../../../lib/ml/theory.ts';
import { formatNumber, formatProbability } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Bars } from '../../core/svg/Bars.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { FunctionPlot } from '../../core/svg/FunctionPlot.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel, QuickSample } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num, useSamples } from '../MultivariateExplorer/shared.ts';
import type { LearningTheoryConfig } from './schema.ts';

const THETA = 0.3;
const MAX_TRIALS = 3000;
const TRIALS_PER_SECOND = 5;
const QUICK_TRIALS = 200;
const INITIAL_TRIALS = 40;
const BINS = 30;

interface Trial {
  learned: number;
  error: number;
  sample: number[];
}

interface PacViewProps {
  config: LearningTheoryConfig;
  conceptId: string;
  title: string;
}

/**
 * Probably approximately correct learning of a threshold on [0, 1]. Each
 * trial draws n points, labels them with the true threshold and keeps the
 * smallest positive point as the learned threshold. The learner is
 * approximately correct when its error is at most epsilon; PAC asks that
 * this happen with probability at least 1 - delta, which here holds as
 * soon as n >= log(1 / delta) / epsilon.
 */
export function PacView({ config, conceptId, title }: PacViewProps) {
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('n', 'Tamaño de la muestra', 'n', 1, 200, 1, initial.n ?? 20, 0),
      num('epsilon', 'Error tolerado', 'ε', 0.01, 0.3, 0.01, initial.epsilon ?? 0.1, 2),
      num('delta', 'Probabilidad de fallar permitida', 'δ', 0.01, 0.5, 0.01, initial.delta ?? 0.05, 2),
    ],
    [initial.n, initial.epsilon, initial.delta],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number>;
  const n = Number(v.n);
  const epsilon = Number(v.epsilon);
  const delta = Number(v.delta);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const draw = useCallback((random: Random): Trial => thresholdTrial(random, n, THETA), [n]);
  const { samples, stepMany, playback } = useSamples(seed, `pac|${n}`, draw, {
    max: MAX_TRIALS,
    rate: TRIALS_PER_SECOND,
    initial: INITIAL_TRIALS,
  });
  const failures = samples.filter((trial) => trial.error > epsilon).length;
  const failureRate = samples.length === 0 ? 0 : failures / samples.length;
  const exact = (1 - epsilon) ** n;
  const bound = Math.exp(-n * epsilon);
  const needed = Math.ceil(Math.log(1 / delta) / epsilon);
  const top = Math.min(1 - THETA, Math.max(2 * epsilon, 6 / n));
  const width = top / BINS;
  const counts = new Array<number>(BINS).fill(0);
  for (const trial of samples) {
    const bin = Math.min(BINS - 1, Math.floor(trial.error / width));
    counts[bin] = (counts[bin] ?? 0) + 1;
  }
  const bars = counts.map((count, i) => ({
    x0: i * width,
    x1: (i + 1) * width,
    value: samples.length === 0 ? 0 : count / samples.length,
    color: (i + 0.5) * width > epsilon ? DATA_COLORS.secondary : DATA_COLORS.primary,
  }));
  const last = samples[samples.length - 1];
  const verdict = exact <= delta ? 'se cumple la garantía PAC' : 'n todavía no basta';
  const description =
    `${samples.length} repeticiones con n = ${n}: el error supera ε = ${formatNumber(epsilon, 2)} en ${formatProbability(failureRate)} de ellas. ` +
    `La probabilidad exacta es (1 - ε)^n = ${formatProbability(exact)}, la cota e^(-nε) = ${formatProbability(bound)} y δ = ${formatNumber(delta, 2)}: ${verdict}. ` +
    `Hacen falta n ≥ ${needed}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values: v }}
      controls={<QuickSample count={QUICK_TRIALS} onClick={() => stepMany(QUICK_TRIALS)} />}
      readouts={[
        { label: 'Repeticiones', value: String(samples.length) },
        { label: 'Fracción con error > ε', value: formatProbability(failureRate), color: DATA_COLORS.secondary },
        { label: 'Probabilidad exacta (1 - ε)ⁿ', value: formatProbability(exact) },
        { label: 'Cota e^(-nε)', value: formatProbability(bound) },
        { label: 'n necesario: ln(1/δ)/ε', value: String(needed) },
        { label: 'Veredicto', value: verdict },
      ]}
      legend={[
        { label: 'Error ≤ ε (aproximadamente correcto)', color: DATA_COLORS.primary },
        { label: 'Error > ε (fallo)', color: DATA_COLORS.secondary },
        { label: 'Umbral verdadero θ', color: DATA_COLORS.text, shape: 'line' as const },
        { label: 'Umbral aprendido', color: DATA_COLORS.tertiary, shape: 'line' as const },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`P\\big(\\text{error} > ${formatNumber(epsilon, 2)}\\big) = (1 - ${formatNumber(epsilon, 2)})^{${n}} = ${formatNumber(exact, 4)} \\le e^{-${n} \\cdot ${formatNumber(epsilon, 2)}} = ${formatNumber(bound, 4)}\\ ${bound <= delta ? '\\le' : '>'}\\ \\delta = ${formatNumber(delta, 2)}`}
      />
      <ChartSvg label={`Última muestra de ${n} puntos con el umbral verdadero y el aprendido`} aspect={0.12} minHeight={70} maxHeight={90}>
        {(box) => {
          const px = (x: number) => box.inner.left + x * box.inner.width;
          const mid = box.inner.top + box.inner.height / 2;
          return (
            <g aria-hidden="true">
              <rect x={px(THETA)} y={box.inner.top} width={px(THETA + epsilon) - px(THETA)} height={box.inner.height} fill={DATA_COLORS.primary} fillOpacity={0.12} />
              <line x1={px(0)} x2={px(1)} y1={mid} y2={mid} stroke={DATA_COLORS.muted} />
              {last?.sample.map((x, i) => (
                <circle key={i} cx={px(x)} cy={mid} r={4} fill={x >= THETA ? DATA_COLORS.secondary : DATA_COLORS.primary} />
              ))}
              <line x1={px(THETA)} x2={px(THETA)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.text} strokeWidth={2} />
              {last && (
                <line x1={px(last.learned)} x2={px(last.learned)} y1={box.inner.top} y2={box.inner.top + box.inner.height} stroke={DATA_COLORS.tertiary} strokeWidth={2.5} strokeDasharray="5 3" />
              )}
            </g>
          );
        }}
      </ChartSvg>
      <FunctionPlot
        xDomain={[0, top]}
        yDomain={[0, Math.max(0.05, ...bars.map((b) => b.value)) * 1.1]}
        xLabel="error del umbral aprendido"
        label={description}
        curves={[]}
        background={({ x, y }) => <Bars bars={bars} xScale={x} yScale={y} color={DATA_COLORS.primary} />}
      >
        {({ x, box }) => (
          <line
            aria-hidden="true"
            x1={x(epsilon)}
            x2={x(epsilon)}
            y1={box.inner.top}
            y2={box.inner.top + box.inner.height}
            stroke={DATA_COLORS.text}
            strokeDasharray="5 4"
          />
        )}
      </FunctionPlot>
    </VizFrame>
  );
}
