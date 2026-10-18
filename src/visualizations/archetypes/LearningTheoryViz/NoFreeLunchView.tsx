import { useMemo } from 'react';
import { allLabelings } from '../../../lib/ml/theory.ts';
import { formatNumber } from '../../../lib/format/number.ts';
import { DATA_COLORS } from '../../core/colors.ts';
import { FormulaLine } from '../../core/FormulaLine.tsx';
import type { ParameterDefinition } from '../../core/parameters.ts';
import { ChartSvg } from '../../core/svg/ChartSvg.tsx';
import { useParameters } from '../../core/useParameters.ts';
import { usePlayback } from '../../core/usePlayback.ts';
import { VizFrame } from '../../core/VizFrame.tsx';
import { CasePanel } from '../MultivariateExplorer/CasePanel.tsx';
import { loadPreset, num } from '../MultivariateExplorer/shared.ts';
import type { LearningTheoryConfig } from './schema.ts';

const DEFAULT_SEEN = [0, 0, 1, 1];
const UNSEEN = 4;
const TARGETS_PER_SECOND = 1.5;

type LearnerId = 'vecino' | 'contrario';

/** Predictions on the unseen points, which sit to the right of the seen ones. */
function predictions(id: LearnerId, seen: readonly number[]): number[] {
  const nearest = seen[seen.length - 1] ?? 0;
  return Array.from({ length: UNSEEN }, () => (id === 'vecino' ? nearest : 1 - nearest));
}

interface NoFreeLunchViewProps {
  config: LearningTheoryConfig;
  title: string;
}

/**
 * The no free lunch theorem on a tiny domain: a few points are seen with
 * their labels and the rest are not. Every way of completing the labels
 * of the unseen points is a possible target. Playback walks through all of
 * them; for any learner the accuracy on the unseen points averages exactly
 * one half, so a learner that copies the nearest label and one that
 * contradicts it tie unless something rules targets out.
 */
export function NoFreeLunchView({ config, title }: NoFreeLunchViewProps) {
  const seen = config.vistos ?? DEFAULT_SEEN;
  const targets = useMemo(() => allLabelings(UNSEEN), []);
  const initial = config.valores ?? {};
  const definitions = useMemo<ParameterDefinition[]>(
    () => [
      num('objetivo', 'Completación mostrada', 'k', 0, targets.length - 1, 1, initial.objetivo ?? 0, 0),
      {
        type: 'toggle' as const,
        key: 'suave',
        label: 'Suponer que la etiqueta cambia poco entre vecinos (sesgo inductivo)',
        default: (initial.suave ?? 0) === 1,
      },
    ],
    [targets.length, initial.objetivo, initial.suave],
  );
  const parameters = useParameters(definitions);
  const v = parameters.values as Record<string, number | boolean>;
  const index = Number(v.objetivo);
  const smooth = Boolean(v.suave);
  // Under the smoothness assumption the label continues across the boundary
  // (the first unseen point copies the last seen one) and changes at most once.
  const allowed = targets.map((target) => {
    if (!smooth) return true;
    const last = seen[seen.length - 1] ?? 0;
    if (target[0] !== last) return false;
    let changes = 0;
    for (let i = 1; i < target.length; i += 1) if (target[i] !== target[i - 1]) changes += 1;
    return changes <= 1;
  });
  const learners: { id: LearnerId; label: string; color: string }[] = [
    { id: 'vecino', label: 'Copia la etiqueta del vecino', color: DATA_COLORS.primary },
    { id: 'contrario', label: 'Contradice al vecino', color: DATA_COLORS.secondary },
  ];
  const accuracy = (id: LearnerId, target: readonly number[]) => {
    const guess = predictions(id, seen);
    return target.reduce((s, label, i) => s + (label === guess[i] ? 1 : 0), 0) / UNSEEN;
  };
  const averages = learners.map((learner) => {
    const values = targets.filter((_, k) => allowed[k]).map((target) => accuracy(learner.id, target));
    return values.reduce((s, a) => s + a, 0) / Math.max(1, values.length);
  });
  const target = targets[index] ?? [];
  const playback = usePlayback({
    step: () => parameters.set('objetivo', Math.min(targets.length - 1, index + 1)),
    reset: () => parameters.set('objetivo', 0),
    rate: TARGETS_PER_SECOND,
    done: index >= targets.length - 1,
    autoplay: false,
  });
  const allowedCount = allowed.filter(Boolean).length;
  const description =
    `${seen.length} puntos vistos con etiquetas ${seen.join('')} y ${UNSEEN} sin ver. Completación ${index + 1} de ${targets.length}: ${target.join('')}` +
    `${allowed[index] ? '' : ' (descartada por el supuesto)'}. Exactitud promedio sobre ${allowedCount} objetivos: ` +
    learners.map((l, i) => `${l.label.toLowerCase()} ${formatNumber(averages[i] ?? 0, 3)}`).join(', ') + '.';

  return (
    <VizFrame
      title={title}
      playback={playback}
      parameters={{ ...parameters, values: v }}
      readouts={[
        { label: 'Objetivos posibles', value: String(allowedCount) },
        ...learners.map((l, i) => ({
          label: `${l.label}: exactitud en este objetivo / promedio`,
          value: `${formatNumber(accuracy(l.id, target), 2)} / ${formatNumber(averages[i] ?? 0, 3)}`,
          color: l.color,
        })),
      ]}
      legend={[
        ...learners.map((l) => ({ label: l.label, color: l.color })),
        { label: 'Objetivo descartado por el supuesto', color: DATA_COLORS.muted },
      ]}
      description={description}
    >
      <CasePanel
        cases={config.casos ?? []}
        onLoad={(preset) => loadPreset(preset, definitions, parameters.set)}
      />
      <FormulaLine
        tex={`\\frac{1}{${allowedCount}}\\sum_{f} \\text{exactitud}(A, f) = ${formatNumber(averages[0] ?? 0, 3)},\\qquad \\frac{1}{${allowedCount}}\\sum_{f} \\text{exactitud}(B, f) = ${formatNumber(averages[1] ?? 0, 3)}`}
      />
      <ChartSvg label={description} aspect={0.55} minHeight={260} maxHeight={420}>
        {(box) => {
          const total = seen.length + UNSEEN;
          const cell = box.inner.width / total;
          const top = box.inner.top + 14;
          const r = Math.min(13, cell / 3);
          const rows = [
            { y: top + 8, values: [...seen, ...target] },
            ...learners.map((l, i) => ({ y: top + 44 + i * 34, values: [...seen, ...predictions(l.id, seen)] })),
          ];
          const chartTop = top + 44 + learners.length * 34 + 20;
          const chartHeight = box.inner.top + box.inner.height - chartTop - 6;
          const barWidth = box.inner.width / targets.length;
          return (
            <g aria-hidden="true">
              <rect x={box.inner.left + seen.length * cell} y={box.inner.top} width={UNSEEN * cell} height={top + 44 + learners.length * 34 - box.inner.top - 10} fill={DATA_COLORS.muted} fillOpacity={0.08} />
              <text x={box.inner.left + seen.length * cell + 4} y={box.inner.top + 10} fontSize={11} fill="var(--color-text-muted)">
                puntos sin ver
              </text>
              {rows.map((row, ri) => (
                <g key={ri}>
                  {row.values.map((label, i) => (
                    <circle
                      key={i}
                      cx={box.inner.left + (i + 0.5) * cell}
                      cy={row.y + r}
                      r={r}
                      fill={ri === 0 ? (label === 1 ? DATA_COLORS.text : 'var(--color-surface)') : label === 1 ? (learners[ri - 1]?.color ?? DATA_COLORS.text) : 'var(--color-surface)'}
                      stroke={ri === 0 ? DATA_COLORS.text : (learners[ri - 1]?.color ?? DATA_COLORS.text)}
                      strokeWidth={2}
                      opacity={ri > 0 && i < seen.length ? 0.35 : 1}
                    />
                  ))}
                </g>
              ))}
              {targets.map((t, k) => {
                const ok = allowed[k];
                return learners.map((l, li) => {
                  const a = accuracy(l.id, t);
                  const h = a * chartHeight;
                  return (
                    <rect
                      key={`${k}-${li}`}
                      x={box.inner.left + k * barWidth + (li * barWidth) / 2 + 1}
                      y={chartTop + chartHeight - h}
                      width={barWidth / 2 - 2}
                      height={Math.max(1, h)}
                      fill={ok ? l.color : DATA_COLORS.muted}
                      fillOpacity={k === index ? 1 : ok ? 0.6 : 0.2}
                    />
                  );
                });
              })}
              <line x1={box.inner.left} x2={box.inner.left + box.inner.width} y1={chartTop + chartHeight / 2} y2={chartTop + chartHeight / 2} stroke={DATA_COLORS.text} strokeDasharray="4 3" />
              <text x={box.inner.left + box.inner.width} y={chartTop + chartHeight / 2 - 4} fontSize={11} textAnchor="end" fill="var(--color-text-muted)">
                exactitud 0.5
              </text>
              <line x1={box.inner.left} x2={box.inner.left + box.inner.width} y1={chartTop + chartHeight} y2={chartTop + chartHeight} stroke={DATA_COLORS.grid} />
            </g>
          );
        }}
      </ChartSvg>
    </VizFrame>
  );
}
