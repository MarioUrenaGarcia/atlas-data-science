import { scaleLinear } from 'd3-scale';
import { useCallback, useMemo } from 'react';
import {
  average,
  blindedTrial,
  type ArmOutcome,
  type Blinding,
  type ControlKind,
} from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import type { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { EstimateHistogram } from '../../shared/EstimateHistogram.tsx';
import type { BlindingConfig } from './schema.ts';
import styles from './TrialSimulator.module.css';
import { averageOf, pilotDomain, sdOf, useRepeatedTrials } from './useRepeatedTrials.ts';

const DEFAULT_REPETITIONS = 300;
const PARTS = [
  { key: 'efecto', label: 'Efecto real del tratamiento', color: DATA_COLORS.primary },
  { key: 'placebo', label: 'Respuesta placebo', color: DATA_COLORS.tertiary },
  { key: 'expectativa', label: 'Expectativa del paciente', color: DATA_COLORS.highlight },
  { key: 'evaluador', label: 'Sesgo del evaluador', color: DATA_COLORS.negative },
] as const;

const BLINDING_LABELS: Record<Blinding, string> = {
  abierto: 'Abierto: todos saben quién recibe qué',
  simple: 'Simple ciego: el paciente no sabe',
  doble: 'Doble ciego: ni paciente ni evaluador saben',
};

type Data = { treated: ArmOutcome; control: ArmOutcome };

/** Components of the measured improvement in each arm of a trial under several blinding schemes. */
export function BlindingView({
  config,
  title,
  conceptId,
}: {
  config: BlindingConfig;
  title: string;
  conceptId: string;
}) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'select',
        key: 'cegamiento',
        label: 'Cegamiento',
        options: (['abierto', 'simple', 'doble'] as const).map((b) => ({
          value: b,
          label: BLINDING_LABELS[b],
        })),
        default: config.cegamiento,
      },
      {
        type: 'select',
        key: 'control',
        label: 'Grupo de control',
        options: [
          { value: 'placebo', label: 'Recibe placebo' },
          { value: 'ninguno', label: 'No recibe nada' },
        ],
        default: config.control,
      },
    ],
    [config.cegamiento, config.control],
  );
  const parameters = useParameters(definitions);
  const blinding = String(parameters.values.cegamiento) as Blinding;
  const control = String(parameters.values.control) as ControlKind;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const spec = useMemo(
    () => ({
      perArm: config.porBrazo,
      effect: config.efecto,
      placeboResponse: config.placebo,
      expectation: config.expectativa,
      assessorBias: config.evaluador,
      noise: config.ruido,
    }),
    [
      config.porBrazo,
      config.efecto,
      config.placebo,
      config.expectativa,
      config.evaluador,
      config.ruido,
    ],
  );
  const simulate = useCallback(
    (random: Random) => blindedTrial(spec, blinding, control, random),
    [spec, blinding, control],
  );
  const measure = useCallback(
    (d: Data) => [average(d.treated.values) - average(d.control.values)],
    [],
  );
  const trials = useRepeatedTrials({
    key: `${blinding}|${control}`,
    seed: seed.seed,
    repetitions: config.repeticiones ?? DEFAULT_REPETITIONS,
    simulate,
    measure,
  });
  const domain = useMemo(() => {
    const worst = pilotDomain(
      seed.seed,
      (r) => blindedTrial(spec, 'abierto', 'ninguno', r),
      measure,
      [config.efecto, 0],
    );
    const best = pilotDomain(seed.seed, (r) => blindedTrial(spec, 'doble', 'placebo', r), measure, [
      config.efecto,
      0,
    ]);
    return [Math.min(worst[0], best[0]), Math.max(worst[1], best[1])] as [number, number];
  }, [seed.seed, spec, measure, config.efecto]);
  const d = trials.current;
  const mT = average(d.treated.values);
  const mC = average(d.control.values);
  const bias =
    d.treated.parts.expectativa +
    d.treated.parts.evaluador +
    d.treated.parts.placebo -
    d.control.parts.placebo;
  const f = (v: number) => formatNumber(v, 2);
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const header = `\\bar{y}_{\\text{trat}} - \\bar{y}_{\\text{ctrl}} = ${f(mT)} - ${f(mC)} = ${f(mT - mC)} = \\underbrace{${f(config.efecto)}}_{\\text{efecto}} + \\underbrace{${f(bias)}}_{\\text{sesgo}} + \\text{azar}`;
  const description =
    `${BLINDING_LABELS[blinding]}; control ${control === 'placebo' ? 'con placebo' : 'sin tratamiento'}. Mejoría promedio ${f(mT)} con tratamiento y ${f(mC)} en el control; ` +
    `diferencia ${f(mT - mC)} frente a un efecto real de ${f(config.efecto)}.`;
  const estimates = trials.series[0] ?? [];

  return (
    <VizFrame
      title={title}
      playback={trials.playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Efecto real', value: `${f(config.efecto)}${unit}`, color: DATA_COLORS.primary },
        {
          label: 'Diferencia observada en este ensayo',
          value: `${f(mT - mC)}${unit}`,
          color: DATA_COLORS.highlight,
        },
        {
          label: 'Sesgo esperado del diseño',
          value: `${f(bias)}${unit}`,
          color: DATA_COLORS.negative,
        },
        { label: 'Ensayos repetidos', value: String(trials.count) },
        {
          label: 'Promedio de las diferencias',
          value: f(averageOf(estimates)),
          color: DATA_COLORS.secondary,
        },
        { label: 'Error estándar observado', value: f(sdOf(estimates)) },
      ]}
      legend={[
        ...PARTS.map((p) => ({ label: p.label, color: p.color })),
        { label: 'Paciente individual', color: DATA_COLORS.muted, shape: 'circle' as const },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={240}
        maxHeight={340}
        margins={{ left: 56, bottom: 36, top: 12, right: 16 }}
      >
        {(box) => {
          const all = [...d.treated.values, ...d.control.values];
          const y = scaleLinear()
            .domain([Math.min(0, ...all), Math.max(...all)])
            .nice()
            .range([box.inner.top + box.inner.height, box.inner.top]);
          const arms = [
            { name: 'Tratamiento', arm: d.treated },
            { name: control === 'placebo' ? 'Placebo' : 'Sin tratamiento', arm: d.control },
          ];
          const width = box.inner.width / 2;
          return (
            <g>
              <Axis
                scale={y}
                orientation="left"
                position={box.inner.left}
                gridLength={box.inner.width}
                ticks={5}
                label={`${config.variable}${unit ? ` (${config.unidad})` : ''}`}
              />
              {arms.map(({ name, arm }, a) => {
                const left = box.inner.left + a * width + width * 0.3;
                const barW = width * 0.4;
                let acc = 0;
                return (
                  <g key={name}>
                    {PARTS.map((part) => {
                      const v = arm.parts[part.key];
                      if (v === 0) return null;
                      const y0 = y(acc);
                      acc += v;
                      return (
                        <rect
                          key={part.key}
                          x={left}
                          y={Math.min(y0, y(acc))}
                          width={barW}
                          height={Math.abs(y(acc) - y0)}
                          fill={part.color}
                          fillOpacity={0.75}
                        />
                      );
                    })}
                    <g aria-hidden="true">
                      {arm.values.slice(0, 120).map((v, i) => (
                        <circle
                          key={i}
                          cx={left + barW + 10 + ((i * 7) % 30)}
                          cy={y(v)}
                          r={2.5}
                          fill={DATA_COLORS.muted}
                          fillOpacity={0.6}
                        />
                      ))}
                    </g>
                    <text
                      x={left + barW / 2}
                      y={box.inner.top + box.inner.height + 20}
                      textAnchor="middle"
                      className={styles.label}
                    >
                      {name}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        }}
      </ChartSvg>
      <EstimateHistogram
        values={estimates}
        domain={domain}
        markers={[
          { value: config.efecto, label: 'efecto real', color: DATA_COLORS.primary },
          ...(estimates.length > 1
            ? [
                {
                  value: averageOf(estimates),
                  label: 'promedio',
                  color: DATA_COLORS.secondary,
                  dashed: true,
                },
              ]
            : []),
        ]}
        label={`Diferencias estimadas en ${trials.count} ensayos`}
        axisLabel={`Diferencia entre grupos${unit ? ` (${config.unidad})` : ''}`}
      />
    </VizFrame>
  );
}
