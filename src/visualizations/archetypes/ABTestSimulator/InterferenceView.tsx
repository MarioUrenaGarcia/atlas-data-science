import { useCallback, useMemo } from 'react';
import {
  communityNetwork,
  interferenceExperiment,
  type CommunityNetwork,
} from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import { averageOf, pilotDomain, useRepeatedTrials } from '../TrialSimulator/useRepeatedTrials.ts';
import type { InterferenceConfig } from './schema.ts';

const DEFAULT_REPETITIONS = 300;

type Design = 'individual' | 'conglomerados';

/**
 * Users connected in communities; a treated user passes part of the effect to
 * its neighbors. Randomizing users makes the control group absorb spillover;
 * randomizing whole communities keeps treated and control users apart.
 */
export function InterferenceView({
  config,
  title,
  conceptId,
}: {
  config: InterferenceConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'diseno',
        label: 'Unidad de aleatorización',
        options: [
          { value: 'individual', label: 'Cada usuario por separado' },
          { value: 'conglomerados', label: 'Comunidades completas' },
        ],
        default: config.diseno,
      },
      {
        type: 'number',
        key: 'derrame',
        label: 'Parte del efecto que se contagia a los vecinos',
        symbol: 'γ',
        min: 0,
        max: 1,
        step: 0.05,
        default: config.derrame,
        digits: 2,
      },
    ],
    [config.diseno, config.derrame],
  );
  const parameters = useParameters(definitions);
  const design = String(parameters.values.diseno) as Design;
  const spill = Number(parameters.values.derrame);
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const network = useMemo<CommunityNetwork>(
    () => communityNetwork(config.usuarios, config.comunidades, new Random(seed.seed)),
    [config.usuarios, config.comunidades, seed.seed],
  );
  const spec = useMemo(
    () => ({ effect: config.efecto, spillover: spill, noise: config.ruido }),
    [config.efecto, spill, config.ruido],
  );
  const simulate = useCallback(
    (random: Random) => ({
      chosen: interferenceExperiment(network, spec, design === 'conglomerados', random),
      other: interferenceExperiment(network, spec, design !== 'conglomerados', random),
    }),
    [network, spec, design],
  );
  const measure = useCallback(
    (d: { chosen: { estimate: number }; other: { estimate: number } }) => [
      d.chosen.estimate,
      d.other.estimate,
    ],
    [],
  );
  const trials = useRepeatedTrials({
    key: `${design}|${spill}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const totalEffect = config.efecto * (1 + spill);
  const domain = useMemo(
    () => pilotDomain(seed.seed, simulate, measure, [totalEffect, config.efecto, 0]),
    [seed.seed, simulate, measure, totalEffect, config.efecto],
  );
  const current = trials.current.chosen;
  const estimates = trials.series[0] ?? [];
  const others = trials.series[1] ?? [];
  const f = (v: number) => formatNumber(v, 2);
  const header = `y_i = \\tau\\,T_i + \\gamma\\,\\tau\\,\\bar{T}_{\\mathcal{N}(i)} + \\varepsilon_i,\\quad \\text{efecto total} = \\tau(1 + \\gamma) = ${f(totalEffect)},\\quad \\hat{\\tau} = ${f(current.estimate)}`;
  const description =
    `${config.usuarios} usuarios en ${config.comunidades} comunidades, aleatorizados ${design === 'individual' ? 'uno por uno' : 'por comunidad'}. ` +
    `Efecto total de lanzar el cambio a todos: ${f(totalEffect)}; estimación de este experimento ${f(current.estimate)}.`;

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Efecto directo τ', value: f(config.efecto) },
        {
          label: 'Efecto total si todos reciben el cambio',
          value: f(totalEffect),
          color: DATA_COLORS.primary,
        },
        {
          label: 'Estimación de este experimento',
          value: f(current.estimate),
          color: DATA_COLORS.highlight,
        },
        { label: 'Experimentos repetidos', value: String(trials.count) },
        {
          label: `Promedio con ${design === 'individual' ? 'usuarios' : 'comunidades'}`,
          value: f(averageOf(estimates)),
          color: DATA_COLORS.secondary,
        },
        {
          label: `Promedio con ${design === 'individual' ? 'comunidades' : 'usuarios'}`,
          value: f(averageOf(others)),
        },
      ]}
      legend={[
        { label: 'Usuario con el cambio', color: DATA_COLORS.secondary, shape: 'circle' },
        { label: 'Usuario de control', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Estimaciones del diseño elegido', color: DATA_COLORS.secondary },
        { label: 'Estimaciones del otro diseño', color: DATA_COLORS.text, shape: 'line' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.55}
        minHeight={240}
        maxHeight={380}
        margins={{ top: 8, right: 8, bottom: 8, left: 8 }}
      >
        {(box) => {
          const px = (i: number) => box.inner.left + (network.x[i] ?? 0) * box.inner.width;
          const py = (i: number) => box.inner.top + (network.y[i] ?? 0) * box.inner.height;
          return (
            <g aria-hidden="true">
              {network.neighbors.flatMap((list, i) =>
                list
                  .filter((j) => j > i)
                  .map((j) => (
                    <line
                      key={`${i}-${j}`}
                      x1={px(i)}
                      y1={py(i)}
                      x2={px(j)}
                      y2={py(j)}
                      stroke={DATA_COLORS.muted}
                      strokeOpacity={0.25}
                    />
                  )),
              )}
              {network.x.map((_, i) => (
                <circle
                  key={i}
                  cx={px(i)}
                  cy={py(i)}
                  r={4.5}
                  fill={current.treated[i] ? DATA_COLORS.secondary : DATA_COLORS.primary}
                  stroke={DATA_COLORS.text}
                  strokeWidth={0.5}
                />
              ))}
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={estimates}
        compare={others}
        domain={domain}
        markers={[
          { value: totalEffect, label: 'efecto total', color: DATA_COLORS.primary },
          { value: config.efecto, label: 'efecto directo', color: DATA_COLORS.muted, dashed: true },
        ]}
        label={`Estimaciones en ${trials.count} experimentos`}
        axisLabel={`Diferencia de medias en ${config.metrica}`}
      />
    </VizFrame>
  );
}
