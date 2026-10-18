import type { VisualizationProps } from '../../types.ts';
import { AscentView } from './AscentView.tsx';
import { CcdView } from './CcdView.tsx';
import { OptimalView } from './OptimalView.tsx';
import type { ResponseSurfaceConfig } from './schema.ts';

/** Response surface methodology: steepest ascent, central composite designs and D-optimal designs. */
export default function ResponseSurface({ params, title, conceptId }: VisualizationProps) {
  const config = params as unknown as ResponseSurfaceConfig;
  switch (config.modo) {
    case 'ascenso':
      return <AscentView config={config} title={title} conceptId={conceptId} />;
    case 'compuesto-central':
      return <CcdView config={config} title={title} />;
    case 'optimo-d':
      return <OptimalView config={config} title={title} />;
  }
}
