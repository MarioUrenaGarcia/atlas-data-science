import { scaleLinear } from 'd3-scale';
import { useMemo, useState } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { tCritical } from '../../../lib/inference/intervals.ts';
import { tostOne, tTestOne } from '../../../lib/inference/tests.ts';
import { mean, standardDeviation } from '../../../lib/stats/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { Axis } from '../../core/svg/Axis.tsx';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, type SeedState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';

const MAX_STUDIES = 300;
const SHOWN = 40;
const STEPS_PER_SECOND = 6;
const ALPHA = 0.05;

interface Study {
  mean: number;
  lower: number;
  upper: number;
  equivalent: boolean;
  different: boolean;
  tostP: number;
}

interface Sim {
  studies: Study[];
  equivalent: number;
  different: number;
}

interface TostViewProps {
  title: string;
  difference: number;
  margin: number;
  n: number;
  sigma: number;
  seed: SeedState;
}

/**
 * Two one-sided tests for equivalence. Each study measures a difference with
 * noise; equivalence is declared when the 90 % interval lies entirely inside
 * the margin (-delta, delta), which is the same as rejecting both one-sided
 * nulls at 5 %. A usual test of no difference answers another question and
 * can be significant or not independently.
 */
export function TostView({ title, difference: d0, margin: m0, n: n0, sigma, seed }: TostViewProps) {
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      {
        type: 'number',
        key: 'difference',
        label: 'Diferencia verdadera',
        symbol: 'Δ',
        min: -3,
        max: 3,
        step: 0.1,
        default: d0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'margin',
        label: 'Margen de equivalencia',
        symbol: 'δ',
        min: 0.1,
        max: 3,
        step: 0.1,
        default: m0,
        digits: 1,
      },
      {
        type: 'number',
        key: 'n',
        label: 'Tamaño de muestra',
        symbol: 'n',
        min: 3,
        max: 400,
        step: 1,
        default: n0,
      },
    ],
    [d0, m0, n0],
  );
  const parameters = useParameters(definitions);
  const difference = Number(parameters.values.difference);
  const margin = Number(parameters.values.margin);
  const n = Number(parameters.values.n);
  const [run, setRun] = useState(0);
  const runKey = `${difference}|${margin}|${n}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [sim, update] = useResettableState<Sim>(`${runKey}|${seed.seed}`, () => ({
    studies: [],
    equivalent: 0,
    different: 0,
  }));
  const crit = tCritical(1 - 2 * ALPHA, n - 1);
  const draw = (count: number) => {
    const g = random();
    update((prev) => {
      const fresh: Study[] = [];
      let eq = prev.equivalent;
      let df = prev.different;
      for (let k = 0; k < count && prev.studies.length + fresh.length < MAX_STUDIES; k += 1) {
        const data = Array.from({ length: n }, () => g.normal(difference, sigma));
        const m = mean(data);
        const half = (crit * standardDeviation(data)) / Math.sqrt(n);
        const tost = tostOne(data, 0, margin);
        const study: Study = {
          mean: m,
          lower: m - half,
          upper: m + half,
          equivalent: tost.pValue < ALPHA,
          different: tTestOne(data, 0).pValue < ALPHA,
          tostP: tost.pValue,
        };
        fresh.push(study);
        if (study.equivalent) eq += 1;
        if (study.different) df += 1;
      }
      return { studies: [...prev.studies, ...fresh], equivalent: eq, different: df };
    });
  };
  const playback = usePlayback({
    step: () => draw(1),
    stepMany: draw,
    reset: () => setRun((v) => v + 1),
    rate: STEPS_PER_SECOND,
    done: sim.studies.length >= MAX_STUDIES,
  });
  const total = sim.studies.length;
  const last = sim.studies[total - 1];
  const recent = sim.studies.slice(-SHOWN).reverse();
  const span = Math.max(margin * 1.6, Math.abs(difference) + (4 * sigma) / Math.sqrt(n));
  const header = last
    ? `IC_{90\\%} = (${formatNumber(last.lower, 2)},\\ ${formatNumber(last.upper, 2)})\\ ${last.equivalent ? '\\subset' : '\\not\\subset'}\\ (-${formatNumber(margin, 1)},\\ ${formatNumber(margin, 1)}),\\quad p_{\\text{TOST}} = \\max(p_1, p_2) = ${formatNumber(last.tostP, 4)}`
    : `H_0: |\\Delta| \\ge \\delta\\quad \\text{frente a}\\quad H_1: |\\Delta| < \\delta`;
  const description =
    `${total} estudios con diferencia verdadera ${formatNumber(difference, 1)}, margen ${formatNumber(margin, 1)} y n = ${n}. ` +
    `Se declaró equivalencia en ${sim.equivalent} y la prueba usual encontró diferencia significativa en ${sim.different}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        { label: 'Estudios', value: String(total) },
        {
          label: 'Equivalencia declarada',
          value: total
            ? `${sim.equivalent} (${formatNumber((100 * sim.equivalent) / total, 1)} %)`
            : '0',
          color: DATA_COLORS.tertiary,
        },
        {
          label: 'Diferencia significativa (prueba usual)',
          value: total
            ? `${sim.different} (${formatNumber((100 * sim.different) / total, 1)} %)`
            : '0',
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Zona de equivalencia', color: DATA_COLORS.positive },
        {
          label: 'Intervalo al 90 % dentro del margen',
          color: DATA_COLORS.tertiary,
          shape: 'line',
        },
        {
          label: 'Intervalo al 90 % que sale del margen',
          color: DATA_COLORS.neutral,
          shape: 'line',
        },
        { label: 'Diferencia verdadera', color: DATA_COLORS.highlight, shape: 'dashed' },
      ]}
      description={description}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.75}
        minHeight={260}
        maxHeight={440}
        margins={{ top: 12, right: 16, bottom: 46, left: 16 }}
      >
        {(box) => {
          const x = scaleLinear()
            .domain([-span, span])
            .range([box.inner.left, box.inner.left + box.inner.width])
            .clamp(true);
          const rowH = box.inner.height / SHOWN;
          return (
            <g>
              <Axis
                scale={x}
                orientation="bottom"
                position={box.inner.top + box.inner.height}
                ticks={7}
                label="Diferencia"
              />
              <g aria-hidden="true">
                <rect
                  x={x(-margin)}
                  width={x(margin) - x(-margin)}
                  y={box.inner.top}
                  height={box.inner.height}
                  fill={DATA_COLORS.positive}
                  opacity={0.12}
                />
                <line
                  x1={x(0)}
                  x2={x(0)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.muted}
                />
                <line
                  x1={x(difference)}
                  x2={x(difference)}
                  y1={box.inner.top}
                  y2={box.inner.top + box.inner.height}
                  stroke={DATA_COLORS.highlight}
                  strokeDasharray="5 3"
                  strokeWidth={2}
                />
                {recent.map((s, i) => {
                  const yy = box.inner.top + (i + 0.5) * rowH;
                  return (
                    <g key={total - i}>
                      <line
                        x1={x(s.lower)}
                        x2={x(s.upper)}
                        y1={yy}
                        y2={yy}
                        stroke={s.equivalent ? DATA_COLORS.tertiary : DATA_COLORS.neutral}
                        strokeWidth={Math.max(1.5, rowH * 0.55)}
                      />
                      <circle
                        cx={x(s.mean)}
                        cy={yy}
                        r={Math.max(1.5, rowH * 0.3)}
                        fill={DATA_COLORS.text}
                      />
                    </g>
                  );
                })}
              </g>
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
