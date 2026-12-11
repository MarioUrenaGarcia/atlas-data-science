import type { VisualizationProps } from '../../types.ts';
import { DurationView } from './DurationView.tsx';
import { MdeView } from './MdeView.tsx';
import { PowerView } from './PowerView.tsx';
import type { PowerAnalysisConfig } from './schema.ts';

/** Planning comparisons: power, minimum detectable effect and the duration of an experiment. */
export default function PowerAnalysis({ params, title }: VisualizationProps) {
  const config = params as unknown as PowerAnalysisConfig;
  switch (config.modo) {
    case 'potencia':
      return <PowerView config={config} title={title} />;
    case 'efecto-minimo':
      return <MdeView config={config} title={title} />;
    case 'duracion':
      return <DurationView config={config} title={title} />;
  }
}
