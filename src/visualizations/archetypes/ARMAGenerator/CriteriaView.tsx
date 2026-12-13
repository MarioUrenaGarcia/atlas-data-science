import { useMemo } from 'react';
import { formatNumber } from '../../../lib/format/number.ts';
import { stepwiseSearch } from '../../../lib/timeseries/index.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { useParameters } from '../../core/useParameters.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import { useStepTimeline } from '../../core/useStepTimeline.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { SeriesChart } from '../../shared/SeriesChart.tsx';
import styles from './ARMAGenerator.module.css';
import { bestCell, criteriaGrid, HIDDEN_MODELS, simulateModel, type Criterion } from './fitting.ts';

const MAX_ORDER = 3;
const NAMES: Record<Criterion, string> = { aic: 'AIC', aicc: 'AICc', bic: 'BIC' };

/**
 * Information criteria of every ARMA(p, q) with p, q up to 3 for a series of a
 * known model. In the grid mode the table fills cell by cell; in the
 * stepwise mode it follows the stepwise search of automatic ARIMA, which
 * visits only some cells and can stop at a local minimum.
 */
export function CriteriaView({
  title,
  stepwise,
  model: model0,
  length,
  criterion: criterion0,
  seed: seed0,
}: {
  title: string;
  stepwise: boolean;
  model: number;
  length: number;
  criterion: Criterion;
  seed: number;
}) {
  const definitions: ParameterDefinition[] = [
    {
      type: 'select',
      key: 'modelo',
      label: 'Modelo que genera la serie',
      options: HIDDEN_MODELS.map((m, i) => ({ value: String(i), label: m.name })),
      default: String(model0),
    },
    {
      type: 'number',
      key: 'n',
      label: 'Longitud de la serie',
      min: 50,
      max: 1000,
      step: 50,
      default: length,
      symbol: 'n',
    },
    {
      type: 'select',
      key: 'criterio',
      label: 'Criterio',
      options: (Object.keys(NAMES) as Criterion[]).map((c) => ({ value: c, label: NAMES[c] })),
      default: criterion0,
    },
  ];
  const parameters = useParameters(definitions);
  const modelIndex = Number(parameters.values.modelo);
  const n = Number(parameters.values.n);
  const criterion = parameters.values.criterio as Criterion;
  const model = HIDDEN_MODELS[modelIndex] ?? HIDDEN_MODELS[0];
  const seed = useSeed(seed0);
  const series = useMemo(
    () => (model ? simulateModel(model, n, seed.seed) : []),
    [model, n, seed.seed],
  );
  const grid = useMemo(() => criteriaGrid(series, MAX_ORDER, MAX_ORDER), [series]);
  const path = useMemo(
    () => stepwiseSearch(grid.map((row) => row.map((c) => c[criterion]))),
    [grid, criterion],
  );
  const order = stepwise
    ? path.steps.map((s) => ({ p: s.p, q: s.q, accepted: s.accepted }))
    : grid.flatMap((row) => row.map((c) => ({ p: c.p, q: c.q, accepted: false })));
  const { index, playback } = useStepTimeline({
    count: order.length,
    labels: [
      'Serie',
      ...order.map(
        (o) => `ARMA(${o.p}, ${o.q})${stepwise ? (o.accepted ? ': mejora' : ': no mejora') : ''}`,
      ),
    ],
    rate: 1.5,
    resetKey: `${seed.seed}|${modelIndex}|${n}|${criterion}|${stepwise}`,
  });
  const visited = order.slice(0, index);
  const isVisited = (p: number, q: number) => visited.some((o) => o.p === p && o.q === q);
  const best = bestCell(grid, criterion);
  const current = visited[visited.length - 1];
  const currentCell = current ? grid[current.p]?.[current.q] : undefined;
  const done = index >= order.length;
  const stepwiseBest = path.best;
  const g = (v: number) => formatNumber(v, 1);
  const tex = currentCell
    ? `\\text{ARMA}(${currentCell.p}, ${currentCell.q}):\\ \\ell = ${g(currentCell.fit?.logLikelihood ?? NaN)},\\ k = ${currentCell.fit?.parameters ?? 0},\\ \\text{${NAMES[criterion]}} = ${g(currentCell[criterion])}`
    : criterion === 'bic'
      ? '\\text{BIC} = -2\\ell + k \\log n'
      : criterion === 'aic'
        ? '\\text{AIC} = -2\\ell + 2k'
        : '\\text{AICc} = -2\\ell + 2k + \\frac{2k(k + 1)}{n - k - 1}';
  const description =
    `Serie de ${n} datos de ${model?.name ?? ''}. ${visited.length} de ${order.length} modelos evaluados con ${NAMES[criterion]}.` +
    (done
      ? stepwise
        ? ` La búsqueda escalonada termina en ARMA(${stepwiseBest.p}, ${stepwiseBest.q}) tras ${order.length} ajustes; el mínimo de toda la tabla es ARMA(${best?.p}, ${best?.q}).`
        : ` El menor ${NAMES[criterion]} es el de ARMA(${best?.p}, ${best?.q}).`
      : '');

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={parameters}
      readouts={[
        {
          label: 'Modelos evaluados',
          value: `${visited.length} de ${stepwise ? `${order.length} (de 16 posibles)` : order.length}`,
        },
        {
          label: 'Modelo verdadero',
          value: `ARMA(${model?.ar.length ?? 0}, ${model?.ma.length ?? 0})`,
        },
        ...(stepwise
          ? [
              {
                label: 'Elegido por la búsqueda',
                value: done ? `ARMA(${stepwiseBest.p}, ${stepwiseBest.q})` : 'al terminar',
                color: DATA_COLORS.highlight,
              },
            ]
          : []),
        {
          label: `Menor ${NAMES[criterion]} de la tabla`,
          value: done || !stepwise ? (best ? `ARMA(${best.p}, ${best.q})` : '') : 'al terminar',
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Modelo evaluado', color: DATA_COLORS.primary, shape: 'square' },
        { label: 'Mínimo de la tabla', color: DATA_COLORS.secondary, shape: 'square' },
        ...(stepwise
          ? [
              {
                label: 'Camino de la búsqueda',
                color: DATA_COLORS.highlight,
                shape: 'square' as const,
              },
            ]
          : []),
      ]}
      description={description}
      dataTable={{
        caption: `${NAMES[criterion]} de cada ARMA(p, q)`,
        columns: ['p', 'q', 'AIC', 'AICc', 'BIC'],
        rows: grid.flat().map((c) => [c.p, c.q, g(c.aic), g(c.aicc), g(c.bic)]),
      }}
    >
      <FormulaLine tex={tex} />
      <SeriesChart
        label="Serie"
        series={[
          { points: series.map((y, t) => ({ x: t + 1, y })), color: DATA_COLORS.primary, width: 1 },
        ]}
        xDomain={[1, n]}
        yDomain={[Math.min(...series) - 0.3, Math.max(...series) + 0.3]}
        xLabel="tiempo t"
        yLabel="valor"
        aspect={0.24}
      />
      <table className={styles.matrix}>
        <caption className={styles.caption}>
          {NAMES[criterion]} de ARMA(p, q): filas p, columnas q
        </caption>
        <thead>
          <tr>
            <th scope="col">p \ q</th>
            {Array.from({ length: MAX_ORDER + 1 }, (_, q) => (
              <th key={q} scope="col">
                {q}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.map((row, p) => (
            <tr key={p}>
              <th scope="row">{p}</th>
              {row.map((cell) => {
                const shown = isVisited(cell.p, cell.q);
                const isBest = done && best && best.p === cell.p && best.q === cell.q;
                const isCurrent = current && current.p === cell.p && current.q === cell.q;
                const onPath =
                  stepwise && done && stepwiseBest.p === cell.p && stepwiseBest.q === cell.q;
                return (
                  <td
                    key={cell.q}
                    className={
                      isCurrent || onPath
                        ? styles.matrixActive
                        : isBest
                          ? styles.matrixBest
                          : undefined
                    }
                  >
                    {shown
                      ? Number.isFinite(cell[criterion])
                        ? g(cell[criterion])
                        : 'no invertible'
                      : stepwise && done
                        ? 'sin ajustar'
                        : ''}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </VizFrame>
  );
}
