import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { CorrelationView } from './CorrelationView.tsx';
import { KpssView } from './KpssView.tsx';
import type { ArmaGeneratorConfig } from './schema.ts';
import { UnitRootView } from './UnitRootView.tsx';

/** ARMA series and the tools that read them: autocorrelations and unit-root tests. */
export default function ARMAGenerator({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ArmaGeneratorConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'acf':
    case 'pacf':
      return (
        <CorrelationView
          title={title}
          partial={config.modo === 'pacf'}
          ar={config.ar ?? [0.6]}
          ma={config.ma ?? []}
          length={config.n ?? 200}
          lags={config.rezagos ?? 20}
          data={config.datos}
          seed={seed}
        />
      );
    case 'raiz-unitaria':
      return (
        <UnitRootView
          title={title}
          test={config.prueba ?? 'adf'}
          phi={config.phi ?? 1}
          theta={config.theta ?? 0}
          length={config.n ?? 100}
          seed={seed}
        />
      );
    case 'kpss':
      return (
        <KpssView
          title={title}
          process={config.proceso ?? 'ruido'}
          phi={config.phi ?? 0.95}
          length={config.n ?? 150}
          seed={seed}
        />
      );
  }
}
