import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { GridView } from './GridView.tsx';
import { OrderedView } from './OrderedView.tsx';
import { QValueView } from './QValueView.tsx';
import type { MultipleTestingGridConfig } from './schema.ts';
import { SimultaneousView } from './SimultaneousView.tsx';

/** Multiple comparisons: families of tests, ordered p-values, q-values and simultaneous intervals. */
export default function MultipleTestingGrid({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as MultipleTestingGridConfig;
  const seed = useSeed(defaultSeed(conceptId, config.semilla));
  switch (config.modo) {
    case 'cuadricula':
      return (
        <GridView
          title={title}
          m={config.pruebas ?? 20}
          pi0={config.nulas ?? 1}
          effect={config.efecto ?? 3}
          alpha={config.alfa ?? 0.05}
          procedure={config.procedimiento ?? 'ninguno'}
          seed={seed}
        />
      );
    case 'ordenados':
      return (
        <OrderedView
          title={title}
          m={config.pruebas ?? 20}
          pi0={config.nulas ?? 0.6}
          effect={config.efecto ?? 3}
          alpha={config.alfa ?? 0.05}
          procedure={config.procedimiento ?? 'benjamini-hochberg'}
          seed={seed}
        />
      );
    case 'qvalores':
      return (
        <QValueView
          title={title}
          m={config.pruebas ?? 1000}
          pi0={config.nulas ?? 0.8}
          effect={config.efecto ?? 3}
          alpha={config.alfa ?? 0.05}
          lambda={config.lambda ?? 0.5}
          seed={seed}
        />
      );
    case 'simultaneos':
      return (
        <SimultaneousView
          title={title}
          k={config.grupos ?? 4}
          n={config.n ?? 10}
          difference={config.diferencia ?? 0}
          alpha={config.alfa ?? 0.05}
          method={config.metodo ?? 'tukey'}
          seed={seed}
        />
      );
  }
}
