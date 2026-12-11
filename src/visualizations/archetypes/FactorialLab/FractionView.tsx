import { useMemo, useState } from 'react';
import {
  aliases,
  definingRelation,
  effectColumn,
  effectEstimate,
  FACTOR_LETTERS,
  fractionalFactorial,
  resolution,
} from '../../../lib/experiments/index.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { Random } from '../../../lib/random/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useReducedMotion } from '../../core/useReducedMotion.ts';
import { useResettableState } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import styles from './FactorialLab.module.css';
import type { FractionConfig } from './schema.ts';

const STAGES_PER_SECOND = 0.6;
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/**
 * A 2^(k-p) fractional factorial: base columns, generated columns as products,
 * the defining relation, and the aliased effects that each column estimates.
 */
export function FractionView({
  config,
  title,
  conceptId,
}: {
  config: FractionConfig;
  title: string;
  conceptId: string;
}) {
  const sets = config.generadores;
  const definitions = useMemo<ParameterDefinition[]>(
    () =>
      sets.length > 1
        ? [
            {
              type: 'select',
              key: 'conjunto',
              label: 'Generadores',
              options: sets.map((g, i) => ({ value: String(i), label: g.join(', ') })),
              default: '0',
            },
          ]
        : [],
    [sets],
  );
  const parameters = useParameters(definitions);
  const setIndex = Number(parameters.values.conjunto ?? 0);
  const generators = useMemo(() => sets[setIndex] ?? sets[0] ?? [], [sets, setIndex]);
  const k = config.k;
  const p = generators.length;
  const design = useMemo(() => fractionalFactorial(k, generators), [k, generators]);
  const runs = design.length;
  const letters = FACTOR_LETTERS.slice(0, k);
  const names = config.nombresFactores ?? [...letters];
  const relation = definingRelation(generators);
  const res = resolution(generators);
  const responses = useMemo(() => {
    const random = new Random(defaultSeed(conceptId, config.semilla));
    return design.map((_, i) => {
      let value = config.media;
      for (const [word, coefficient] of Object.entries(config.modelo)) {
        value += coefficient * (effectColumn(design, word)[i] ?? 0);
      }
      return value + (config.ruido ? random.normal(0, config.ruido) : 0);
    });
  }, [design, config.media, config.modelo, config.ruido, config.semilla, conceptId]);
  const stages = p + 3;
  const reducedMotion = useReducedMotion();
  const [run, setRun] = useState(0);
  const [stage, update] = useResettableState<number>(`${generators.join('|')}|${run}`, () =>
    reducedMotion ? stages - 1 : 0,
  );
  const playback = usePlayback({
    step: () => update((v) => Math.min(stages - 1, v + 1)),
    reset: () => setRun((v) => v + 1),
    rate: STAGES_PER_SECOND,
    done: stage >= stages - 1,
  });
  const shownColumns = Math.min(k, k - p + stage);
  const showResponses = stage >= p + 1;
  const showEstimates = stage >= p + 2;
  const trueEffect = (w: string) => 2 * (config.modelo[w] ?? 0);
  const twoFactorAliases = (w: string) => aliases(w, generators).filter((a) => a.length <= 3);
  const estimateOf = (w: string) => effectEstimate(design, responses, w);
  const f = (v: number) => formatNumber(v, 2);
  const generatorIndex = stage - 1;
  const header =
    stage === 0
      ? `2^{${k}-${p}} = ${runs}\\ \\text{corridas: factorial completo en } ${letters
          .slice(0, k - p)
          .split('')
          .join(',\\ ')}`
      : stage <= p
        ? `${generators[generatorIndex]?.replace('=', ' = ')}\\quad\\Rightarrow\\quad I = ${relation.join(' = ')}`
        : showEstimates
          ? `\\hat{\\ell}_{A} = ${f(estimateOf('A'))}\\ \\text{estima}\\ A + ${twoFactorAliases('A').join(' + ') || '\\dots'},\\quad \\text{resolución } ${ROMAN[res] ?? res}`
          : `I = ${relation.join(' = ')},\\quad \\text{resolución } ${ROMAN[res] ?? res}`;
  const unit = config.unidad ? ` ${config.unidad}` : '';
  const description = `Diseño 2 a la ${k} menos ${p} con generadores ${generators.join(', ')}; relación definitoria I = ${relation.join(' = ')}; resolución ${res}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={parameters}
      readouts={[
        { label: 'Corridas', value: `${runs} de ${2 ** k}` },
        { label: 'Relación definitoria', value: `I = ${relation.join(' = ')}` },
        { label: 'Resolución', value: ROMAN[res] ?? String(res), color: DATA_COLORS.highlight },
        ...(showEstimates
          ? [...letters].map((l) => ({
              label: `Columna ${l} estima ${[l, ...twoFactorAliases(l)].join(' + ')}`,
              value: `${f(estimateOf(l))}${unit} (real ${f(trueEffect(l))})`,
            }))
          : []),
      ]}
      legend={[
        { label: 'Nivel alto (+)', color: DATA_COLORS.primary },
        { label: 'Nivel bajo (-)', color: DATA_COLORS.secondary },
        { label: 'Columna generada', color: DATA_COLORS.highlight, shape: 'line' },
      ]}
      description={description}
      dataTable={{
        caption: 'Matriz del diseño fraccionado',
        columns: ['Corrida', ...names, config.variable],
        rows: design.map((row, i) => [
          String(i + 1),
          ...row.map((v) => (v > 0 ? '+' : '-')),
          f(responses[i] ?? 0),
        ]),
      }}
    >
      <FormulaLine tex={header} />
      <ChartSvg
        label={description}
        aspect={0.6}
        minHeight={260}
        maxHeight={460}
        margins={{ top: 26, bottom: 8, left: 44, right: 8 }}
      >
        {(box) => {
          const columns = k + 1;
          const cw = box.inner.width / columns;
          const ch = box.inner.height / runs;
          return (
            <g>
              {[...letters].map((l, j) => (
                <text
                  key={l}
                  x={box.inner.left + (j + 0.5) * cw}
                  y={box.inner.top - 8}
                  textAnchor="middle"
                  className={styles.label}
                >
                  {j >= k - p ? `${l} = ${generators[j - (k - p)]?.split('=')[1] ?? ''}` : l}
                </text>
              ))}
              <text
                x={box.inner.left + (k + 0.5) * cw}
                y={box.inner.top - 8}
                textAnchor="middle"
                className={styles.label}
              >
                y
              </text>
              {design.map((row, i) => (
                <g key={i}>
                  <text
                    x={box.inner.left - 8}
                    y={box.inner.top + (i + 0.5) * ch}
                    textAnchor="end"
                    dominantBaseline="middle"
                    className={styles.labelMuted}
                  >
                    {i + 1}
                  </text>
                  {row.map((v, j) =>
                    j < shownColumns ? (
                      <g key={j}>
                        <rect
                          x={box.inner.left + j * cw + 2}
                          y={box.inner.top + i * ch + 1}
                          width={cw - 4}
                          height={ch - 2}
                          rx={3}
                          fill={v > 0 ? DATA_COLORS.primary : DATA_COLORS.secondary}
                          fillOpacity={0.55}
                          stroke={j >= k - p ? DATA_COLORS.highlight : 'none'}
                          strokeWidth={2}
                        />
                        <text
                          x={box.inner.left + (j + 0.5) * cw}
                          y={box.inner.top + (i + 0.5) * ch}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className={styles.cell}
                        >
                          {v > 0 ? '+' : '-'}
                        </text>
                      </g>
                    ) : null,
                  )}
                  {showResponses && (
                    <text
                      x={box.inner.left + (k + 0.5) * cw}
                      y={box.inner.top + (i + 0.5) * ch}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className={styles.cell}
                    >
                      {formatNumber(responses[i] ?? 0, 1)}
                    </text>
                  )}
                </g>
              ))}
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
