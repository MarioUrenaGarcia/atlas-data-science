import { useMemo, useState } from 'react';
import { standardNormalQuantile } from '../../../lib/distributions/special.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { FitText } from '../../shared/FitText.tsx';
import styles from './ABTestSimulator.module.css';
import { pct } from './format.ts';
import type { MultivariateConfig } from './schema.ts';

const STEPS = 20;
const STEPS_PER_SECOND = 3;
const Z = standardNormalQuantile(0.975);

/** A 2×2 multivariate test: four combinations share the traffic and give main effects and an interaction. */
export function MultivariateView({
  config,
  title,
  conceptId,
}: {
  config: MultivariateConfig;
  title: string;
  conceptId: string;
}) {
  const [fa, fb] = config.factores;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const batches = useMemo(() => {
    const random = new Random(seed.seed + 19 * run);
    const per = Math.max(1, Math.round(config.usuariosPorCelda / STEPS));
    return Array.from({ length: STEPS }, () =>
      config.tasas.map((row) => row.map((p) => random.binomial(per, p))),
    );
  }, [seed.seed, run, config.usuariosPorCelda, config.tasas]);
  const reducedMotion = useReducedMotion();
  const [step, update] = useResettableState<number>(`${seed.seed}|${run}`, () =>
    reducedMotion ? STEPS : 1,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(STEPS, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: step >= STEPS,
  });
  const per = Math.max(1, Math.round(config.usuariosPorCelda / STEPS)) * step;
  const successes = [0, 1].map((i) =>
    [0, 1].map((j) => batches.slice(0, step).reduce((a, b) => a + (b[i]?.[j] ?? 0), 0)),
  );
  const rates = successes.map((row) => row.map((s) => s / per));
  const r = (i: number, j: number) => rates[i]?.[j] ?? 0;
  const mainA = (r(1, 0) + r(1, 1) - r(0, 0) - r(0, 1)) / 2;
  const mainB = (r(0, 1) + r(1, 1) - r(0, 0) - r(1, 0)) / 2;
  const interaction = (r(1, 1) - r(1, 0) - (r(0, 1) - r(0, 0))) / 2;
  const seEffect =
    Math.sqrt(
      [0, 1]
        .flatMap((i) => [0, 1].map((j) => (r(i, j) * (1 - r(i, j))) / per))
        .reduce((a, b) => a + b, 0),
    ) / 2;
  const t = config.tasas;
  const trueA = (t[1][0] + t[1][1] - (t[0][0] + t[0][1])) / 2;
  const trueInteraction = (t[1][1] - t[1][0] - (t[0][1] - t[0][0])) / 2;
  const header = `\\hat{A} = \\tfrac{1}{2}[(p_{21} + p_{22}) - (p_{11} + p_{12})] = ${formatNumber(mainA, 4)},\\quad \\widehat{AB} = \\tfrac{1}{2}[(p_{22} - p_{21}) - (p_{12} - p_{11})] = ${formatNumber(interaction, 4)}`;
  const description =
    `Prueba multivariante de ${fa.nombre} por ${fb.nombre} con ${per} usuarios por combinación. ` +
    `Efecto de ${fa.nombre} ${pct(mainA)}, de ${fb.nombre} ${pct(mainB)} e interacción ${pct(interaction)}, cada uno con margen de ${pct(Z * seEffect)}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      readouts={[
        { label: 'Usuarios por combinación', value: String(per) },
        {
          label: `Efecto principal de ${fa.nombre}`,
          value: `${pct(mainA)} ± ${pct(Z * seEffect)}`,
          color: DATA_COLORS.primary,
        },
        {
          label: `Efecto principal de ${fb.nombre}`,
          value: `${pct(mainB)} ± ${pct(Z * seEffect)}`,
          color: DATA_COLORS.secondary,
        },
        {
          label: 'Interacción',
          value: `${pct(interaction)} ± ${pct(Z * seEffect)}`,
          color: DATA_COLORS.highlight,
        },
        { label: `Efecto real de ${fa.nombre}`, value: pct(trueA) },
        { label: 'Interacción real', value: pct(trueInteraction) },
      ]}
      legend={[
        {
          label: 'Tasa de conversión de cada combinación (más oscuro, mayor)',
          color: DATA_COLORS.primary,
        },
      ]}
      description={description}
      dataTable={{
        caption: `Conversión por combinación de ${fa.nombre} y ${fb.nombre}`,
        columns: [`${fa.nombre} \\ ${fb.nombre}`, fb.niveles[0], fb.niveles[1]],
        rows: [0, 1].map((i) => [fa.niveles[i] ?? '', pct(r(i, 0)), pct(r(i, 1))]),
      }}
    >
      <FormulaLine tex={header} />
      <p className={styles.caption}>
        Cada usuario ve una de las cuatro combinaciones; cada efecto usa a todos los usuarios
      </p>
      <ChartSvg
        label={description}
        aspect={0.5}
        minHeight={220}
        maxHeight={320}
        margins={{ top: 28, left: 120, right: 16, bottom: 16 }}
      >
        {(box) => {
          const cw = box.inner.width / 2;
          const ch = box.inner.height / 2;
          const all = rates.flat();
          const lo = Math.min(...all);
          const hi = Math.max(...all);
          return (
            <g>
              {fb.niveles.map((name, j) => (
                <FitText
                  key={j}
                  x={box.inner.left + (j + 0.5) * cw}
                  y={box.inner.top - 10}
                  text={`${fb.nombre}: ${name}`}
                  maxWidth={cw - 6}
                  fontSize={12}
                  minFontSize={9}
                  maxLines={1}
                  className={styles.label}
                />
              ))}
              {fa.niveles.map((name, i) => (
                <FitText
                  key={i}
                  x={box.inner.left - 8}
                  y={box.inner.top + (i + 0.5) * ch}
                  text={`${fa.nombre}: ${name}`}
                  maxWidth={box.inner.left - 14}
                  fontSize={12}
                  minFontSize={9}
                  textAnchor="end"
                  className={styles.label}
                />
              ))}
              {[0, 1].map((i) =>
                [0, 1].map((j) => {
                  const v = r(i, j);
                  const se = Math.sqrt((v * (1 - v)) / per);
                  return (
                    <g key={`${i}${j}`}>
                      <rect
                        x={box.inner.left + j * cw + 3}
                        y={box.inner.top + i * ch + 3}
                        width={cw - 6}
                        height={ch - 6}
                        rx={6}
                        fill={DATA_COLORS.primary}
                        fillOpacity={0.12 + 0.6 * ((v - lo) / Math.max(1e-9, hi - lo))}
                      />
                      <text
                        x={box.inner.left + (j + 0.5) * cw}
                        y={box.inner.top + (i + 0.5) * ch - 8}
                        textAnchor="middle"
                        className={styles.cell}
                      >
                        {pct(v)}
                      </text>
                      <text
                        x={box.inner.left + (j + 0.5) * cw}
                        y={box.inner.top + (i + 0.5) * ch + 12}
                        textAnchor="middle"
                        className={styles.labelMuted}
                      >{`± ${pct(Z * se)}`}</text>
                    </g>
                  );
                }),
              )}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
