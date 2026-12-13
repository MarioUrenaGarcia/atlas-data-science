import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { EtsView } from './EtsView.tsx';
import { ExogenousView } from './ExogenousView.tsx';
import { HoltView } from './HoltView.tsx';
import { HoltWintersView } from './HoltWintersView.tsx';
import type { ForecastVizConfig } from './schema.ts';
import { SesView } from './SesView.tsx';
import { TransferView } from './TransferView.tsx';

/** Forecasting methods step by step: exponential smoothing, Holt, Holt-Winters and ETS models. */
export default function ForecastViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as ForecastVizConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'exponencial-simple':
      return (
        <SesView
          title={title}
          alpha={config.alpha ?? 0.3}
          initial={config.nivelInicial}
          data={config.datos}
          seed={seed}
        />
      );
    case 'holt':
      return (
        <HoltView
          title={title}
          alpha={config.alpha ?? 0.4}
          beta={config.beta ?? 0.1}
          damped={config.amortiguada ?? false}
          phi={config.phi ?? 0.9}
          initial={
            config.nivelInicial !== undefined && config.pendienteInicial !== undefined
              ? { level: config.nivelInicial, trend: config.pendienteInicial }
              : undefined
          }
          data={config.datos}
          seed={seed}
        />
      );
    case 'holt-winters':
      return (
        <HoltWintersView
          title={title}
          form={config.forma ?? 'aditiva'}
          alpha={config.alpha ?? 0.3}
          beta={config.beta ?? 0.05}
          gamma={config.gamma ?? 0.2}
          growing={config.creciente ?? true}
          seed={seed}
        />
      );
    case 'arimax':
    case 'regresion-arima':
      return (
        <ExogenousView
          title={title}
          kind={config.modo}
          rho={config.rho ?? 0.7}
          include={config.incluir ?? true}
          known={config.futuraConocida ?? true}
          seed={seed}
        />
      );
    case 'transferencia':
      return (
        <TransferView
          title={title}
          omega={config.omega ?? 4}
          delta={config.delta ?? 0.5}
          delay={config.retardo ?? 1}
          seed={seed}
        />
      );
    case 'ets':
      return (
        <EtsView
          title={title}
          series={config.serie ?? 'estacional'}
          error={config.error ?? 'A'}
          seed={seed}
        />
      );
  }
}
