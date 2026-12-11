import type { VisualizationProps } from '../../types.ts';
import { CubeView } from './CubeView.tsx';
import { FractionView } from './FractionView.tsx';
import { InteractionView } from './InteractionView.tsx';
import type { FactorialLabConfig } from './schema.ts';

/** Factorial experiments: interaction plots, effects on the cube and fractional designs with aliasing. */
export default function FactorialLab({ params, title, conceptId }: VisualizationProps) {
  const config = params as unknown as FactorialLabConfig;
  switch (config.modo) {
    case 'interaccion':
      return <InteractionView config={config} title={title} />;
    case 'cubo':
      return <CubeView config={config} title={title} />;
    case 'fraccionado':
      return <FractionView config={config} title={title} conceptId={conceptId} />;
  }
}
