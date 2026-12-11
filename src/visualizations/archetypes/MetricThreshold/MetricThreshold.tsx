import type { VisualizationProps } from '../../types.ts';
import { CalibrationView } from './CalibrationView.tsx';
import { CostView } from './CostView.tsx';
import { GainView } from './GainView.tsx';
import { MulticlassView } from './MulticlassView.tsx';
import { RankingView } from './RankingView.tsx';
import { RegressionMetricsView } from './RegressionMetricsView.tsx';
import type { MetricThresholdConfig } from './schema.ts';
import { ThresholdView } from './ThresholdView.tsx';

/**
 * How to measure a model: a sliding threshold linked to the confusion
 * matrix, the ROC and precision-recall curves, calibration diagrams,
 * averages over classes, decisions with costs, gain and lift, ranking
 * metrics and regression errors.
 */
export default function MetricThreshold({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as MetricThresholdConfig;
  switch (config.modo) {
    case 'umbral':
      return <ThresholdView config={config} conceptId={conceptId} title={title} />;
    case 'calibracion':
      return <CalibrationView config={config} conceptId={conceptId} title={title} />;
    case 'multiclase':
      return <MulticlassView config={config} title={title} />;
    case 'costos':
      return <CostView config={config} conceptId={conceptId} title={title} />;
    case 'ganancia':
      return <GainView config={config} conceptId={conceptId} title={title} />;
    case 'ranking':
      return <RankingView config={config} conceptId={conceptId} title={title} />;
    case 'regresion':
      return <RegressionMetricsView config={config} conceptId={conceptId} title={title} />;
  }
}
