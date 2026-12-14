import type { VisualizationProps } from '../../types.ts';
import { HdiView } from './HdiView.tsx';
import { IntervalView } from './IntervalView.tsx';
import { LossView } from './LossView.tsx';
import { MapView } from './MapView.tsx';
import type { SummaryLabConfig } from './schema.ts';

/**
 * Summaries of a posterior: the MAP estimate and its dependence on the
 * parametrization, the mean and the median as minimizers of expected losses,
 * credible intervals checked with posterior draws, and the highest density
 * interval found by lowering a density threshold.
 */
export default function SummaryLab({ params, title, conceptId }: VisualizationProps) {
  const config = params as unknown as SummaryLabConfig;
  switch (config.modo) {
    case 'map':
      return <MapView title={title} config={config} />;
    case 'media-mediana':
      return <LossView title={title} config={config} />;
    case 'intervalo':
      return <IntervalView title={title} config={config} conceptId={conceptId} />;
    case 'hdi':
      return <HdiView title={title} config={config} />;
  }
}
