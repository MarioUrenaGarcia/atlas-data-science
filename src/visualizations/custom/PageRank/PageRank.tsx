import { useCallback, useId, useMemo, useState } from 'react';
import { Button } from '../../../components/ui/Button.tsx';
import { formatNumber } from '../../../lib/format/number.ts';
import { pagerank, pagerankIterates, surferStep } from '../../../lib/stochastic/markovModels.ts';
import { totalVariation } from '../../../lib/stochastic/markov.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { defaultSeed } from '../../core/defaultSeed.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import { defineParameters } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { useRandomSource, useResettableState, useSeed } from '../../core/useSeededRandom.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import type { VisualizationProps } from '../../types.ts';
import { DiscreteBars } from '../../shared/DiscreteBars.tsx';
import type { PageRankConfig } from './schema.ts';
import styles from './PageRank.module.css';

const STEPS_PER_SECOND = 3;
const MAX_STEPS = 4000;
const MAX_ITERATIONS = 40;
const NODE_MIN = 12;
const NODE_SCALE = 70;

interface SurferState {
  steps: number;
  page: number;
  previous: number | null;
  jumped: boolean;
  visits: number[];
}

/**
 * PageRank as the stationary law of a random surfer: with probability d it
 * follows an outgoing link at random and otherwise jumps to any page. The
 * surfer's visit frequencies, the power iteration r_{k+1} = r_k G shown one
 * iterate per step, and the exact ranks agree. Links can be added or removed.
 */
export default function PageRank({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as PageRankConfig;
  const markerId = `pr-arrow-${useId().replace(/:/g, '')}`;
  const pages = config.paginas;
  const size = pages.length;
  const pageOptions = pages.map((name, i) => ({ value: String(i), label: name }));
  const definitions = useMemo(
    () =>
      defineParameters([
        {
          type: 'number',
          key: 'amortiguamiento',
          label: 'Amortiguamiento',
          symbol: 'd',
          min: 0,
          max: 1,
          step: 0.01,
          digits: 2,
          default: config.amortiguamiento ?? 0.85,
        },
        ...(config.editable === false
          ? []
          : [
              {
                type: 'select' as const,
                key: 'desde',
                label: 'Enlace desde',
                options: pageOptions,
                default: '0',
              },
              {
                type: 'select' as const,
                key: 'hacia',
                label: 'Enlace hacia',
                options: pageOptions,
                default: '1',
              },
            ]),
      ]),
    [config.amortiguamiento, config.editable, pageOptions],
  );
  const parameters = useParameters(definitions);
  const values = parameters.values as Record<string, number | string>;
  const damping = Number(values.amortiguamiento);
  const [links, setLinks] = useState<number[][]>(() =>
    config.enlaces.map((targets) => [...new Set(targets)]),
  );
  const from = Number(values.desde ?? 0);
  const to = Number(values.hacia ?? 1);
  const exists = links[from]?.includes(to) ?? false;
  const toggleLink = () => {
    if (from === to) return;
    setLinks((previous) =>
      previous.map((targets, i) =>
        i !== from
          ? targets
          : targets.includes(to)
            ? targets.filter((j) => j !== to)
            : [...targets, to],
      ),
    );
  };

  const exact = useMemo(() => pagerank(links, damping), [links, damping]);
  const iterates = useMemo(
    () => pagerankIterates(links, damping, MAX_ITERATIONS),
    [links, damping],
  );
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  const [run, setRun] = useState(0);
  const runKey = `${JSON.stringify(links)}|${damping}|${run}`;
  const random = useRandomSource(seed.seed, runKey);
  const [state, update] = useResettableState<SurferState>(`${runKey}|${seed.seed}`, () => ({
    steps: 0,
    page: 0,
    previous: null,
    jumped: false,
    visits: pages.map((_, i): number => (i === 0 ? 1 : 0)),
  }));
  const stepMany = useCallback(
    (count: number) => {
      const generator = random();
      update((previous) => {
        let page = previous.page;
        let before = previous.previous;
        let jumped = previous.jumped;
        const visits = [...previous.visits];
        const total = Math.min(count, MAX_STEPS - previous.steps);
        for (let i = 0; i < total; i += 1) {
          before = page;
          const move = surferStep(links, page, damping, generator);
          page = move.page;
          jumped = move.jumped;
          visits[page] = (visits[page] ?? 0) + 1;
        }
        return { steps: previous.steps + total, page, previous: before, jumped, visits };
      });
    },
    [random, update, links, damping],
  );
  const playback = usePlayback({
    step: () => stepMany(1),
    stepMany,
    reset: () => setRun((value) => value + 1),
    rate: STEPS_PER_SECOND,
    done: state.steps >= MAX_STEPS,
  });

  const k = Math.min(state.steps, MAX_ITERATIONS);
  const iterate = iterates[k] ?? exact.rank;
  const previousIterate = iterates[Math.max(0, k - 1)] ?? iterate;
  const change = iterate.reduce(
    (total, value, i) => total + Math.abs(value - (previousIterate[i] ?? 0)),
    0,
  );
  const totalVisits = state.visits.reduce((s, v) => s + v, 0);
  const frequencies = state.visits.map((v) => v / Math.max(1, totalVisits));
  const top = exact.rank.indexOf(Math.max(...exact.rank));
  const positions = pages.map((_, i) => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / size;
    return [0.5 + 0.38 * Math.cos(angle), 0.5 + 0.38 * Math.sin(angle)] as const;
  });
  const vector = (v: readonly number[]) => `(${v.map((x) => formatNumber(x, 3)).join(',\\ ')})`;

  const description =
    `Con amortiguamiento ${formatNumber(damping, 2)}, el rango de cada página es ${pages.map((p, i) => `${p} ${formatNumber(exact.rank[i] ?? 0, 3)}`).join(', ')}. ` +
    `El navegante lleva ${state.steps} pasos y está en ${pages[state.page]}${state.jumped ? ', al que llegó con un salto aleatorio' : ''}.`;

  return (
    <VizFrame
      title={title}
      playback={playback}
      seed={seed}
      parameters={{ ...parameters, values }}
      controls={
        config.editable === false ? undefined : (
          <Button size="small" variant="ghost" onClick={toggleLink} disabled={from === to}>
            {exists
              ? `Quitar el enlace de ${pages[from]} a ${pages[to]}`
              : `Agregar el enlace de ${pages[from]} a ${pages[to]}`}
          </Button>
        )
      }
      readouts={[
        { label: 'Pasos del navegante', value: String(state.steps) },
        {
          label: 'Página actual',
          value: `${pages[state.page]}${state.jumped ? ' (salto)' : ''}`,
          color: DATA_COLORS.highlight,
        },
        { label: `Iteración de potencia k`, value: String(k) },
        { label: 'Cambio ‖rₖ - rₖ₋₁‖₁', value: formatNumber(change, 5) },
        {
          label: 'Página con mayor rango',
          value: `${pages[top]} (${formatNumber(exact.rank[top] ?? 0, 3)})`,
          color: DATA_COLORS.primary,
        },
        {
          label: 'Distancia entre visitas y rango',
          value: formatNumber(totalVariation(frequencies, exact.rank), 4),
          color: DATA_COLORS.secondary,
        },
      ]}
      legend={[
        { label: 'Navegante', color: DATA_COLORS.highlight, shape: 'circle' },
        { label: 'Tamaño del nodo: rango exacto', color: DATA_COLORS.primary, shape: 'circle' },
        { label: 'Frecuencia de visitas', color: DATA_COLORS.secondary },
        { label: 'Iteración de potencia rₖ', color: DATA_COLORS.primary, shape: 'circle' },
      ]}
      description={description}
    >
      <FormulaLine
        tex={`\\mathbf{r}_{${k}} = \\mathbf{r}_{${Math.max(0, k - 1)}}\\mathbf{G} = ${vector(iterate)}, \\qquad \\mathbf{G} = ${formatNumber(damping, 2)}\\,\\mathbf{S} + \\tfrac{${formatNumber(1 - damping, 2)}}{${size}}\\mathbf{1}\\mathbf{1}^\\top`}
      />
      <div className={styles.pair}>
        <ChartSvg
          label={`Grafo de páginas con el navegante en ${pages[state.page]}`}
          aspect={0.85}
          minHeight={260}
          maxHeight={380}
          margins={{ left: 12, right: 12, top: 12, bottom: 12 }}
        >
          {(box) => {
            const px = (u: number) => box.inner.left + u * box.inner.width;
            const py = (v: number) => box.inner.top + v * box.inner.height;
            const radius = (i: number) =>
              NODE_MIN + NODE_SCALE * Math.sqrt(exact.rank[i] ?? 0) * 0.5;
            return (
              <g aria-hidden="true">
                <defs>
                  <marker
                    id={markerId}
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M0,0 L10,5 L0,10 z" fill={DATA_COLORS.muted} />
                  </marker>
                </defs>
                {links.flatMap((targets, i) =>
                  targets.map((j) => {
                    const [ax = 0, ay = 0] = positions[i] ?? [];
                    const [bx = 0, by = 0] = positions[j] ?? [];
                    const x1 = px(ax);
                    const y1 = py(ay);
                    const x2 = px(bx);
                    const y2 = py(by);
                    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
                    const ux = (x2 - x1) / length;
                    const uy = (y2 - y1) / length;
                    // Offset both ends sideways so that two opposite links do not overlap.
                    const ox = -uy * 4;
                    const oy = ux * 4;
                    const active = state.previous === i && state.page === j && !state.jumped;
                    return (
                      <line
                        key={`${i}-${j}`}
                        x1={x1 + ux * radius(i) + ox}
                        y1={y1 + uy * radius(i) + oy}
                        x2={x2 - ux * (radius(j) + 3) + ox}
                        y2={y2 - uy * (radius(j) + 3) + oy}
                        stroke={active ? DATA_COLORS.highlight : DATA_COLORS.muted}
                        strokeWidth={active ? 3 : 1.4}
                        markerEnd={`url(#${markerId})`}
                      />
                    );
                  }),
                )}
                {positions.map(([u, v], i) => (
                  <g key={i}>
                    <circle
                      cx={px(u)}
                      cy={py(v)}
                      r={radius(i)}
                      fill={DATA_COLORS.primary}
                      fillOpacity={0.18}
                      stroke={DATA_COLORS.primary}
                      strokeWidth={1.5}
                    />
                    {i === state.page && (
                      <circle cx={px(u)} cy={py(v)} r={7} fill={DATA_COLORS.highlight} />
                    )}
                    <text
                      x={px(u)}
                      y={py(v) + radius(i) + 14}
                      textAnchor="middle"
                      fontSize={12}
                      fill={DATA_COLORS.text}
                    >
                      {pages[i]}
                    </text>
                  </g>
                ))}
              </g>
            );
          }}
        </ChartSvg>
        <div>
          <p className={styles.panelTitle}>Visitas del navegante contra la iteración de potencia</p>
          <DiscreteBars
            bars={frequencies.map((value, i) => ({ x: i + 1, value, exact: iterate[i] ?? 0 }))}
            domain={[1, size]}
            label="Frecuencia de visitas de cada página con el vector de la iteración de potencia"
            xLabel={`página (${pages.map((p, i) => `${i + 1} ${p}`).join(', ')})`}
            aspect={0.85}
            minTop={0.2}
          />
        </div>
      </div>
    </VizFrame>
  );
}
