import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { BacktestView } from './BacktestView.tsx';
import { BenchmarksView } from './BenchmarksView.tsx';
import { CrostonView } from './CrostonView.tsx';
import { EtsView } from './EtsView.tsx';
import { HierarchyView } from './HierarchyView.tsx';
import { HorizonView } from './HorizonView.tsx';
import { IntervalsView } from './IntervalsView.tsx';
import { LeakView } from './LeakView.tsx';
import { MetricsView } from './MetricsView.tsx';
import { PinballView } from './PinballView.tsx';
import { ProbabilisticView } from './ProbabilisticView.tsx';
import { RollingOriginView } from './RollingOriginView.tsx';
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
    case 'horizonte':
      return (
        <HorizonView
          title={title}
          phi={config.phi ?? 0.9}
          last={config.ultimo ?? 110}
          seed={seed}
        />
      );
    case 'referencias':
      return (
        <BenchmarksView
          title={title}
          series={config.serie ?? 'tendencia-estacional'}
          data={config.datos}
          seed={seed}
        />
      );
    case 'probabilistico':
      return (
        <ProbabilisticView
          title={title}
          median={config.mediana ?? 120}
          q90={config.cuantil90 ?? 150}
          over={config.sobra ?? 3}
          short={config.falta ?? 5}
        />
      );
    case 'intervalos':
      return (
        <IntervalsView
          title={title}
          method={config.metodo ?? 'normal'}
          shocks={config.choques ?? 'normal'}
          sigma={config.sigma ?? 5}
          last={config.ultimo ?? 200}
          known={config.sigmaConocida ?? false}
          seed={seed}
        />
      );
    case 'metricas':
      return (
        <MetricsView
          title={title}
          outlier={config.atipico ?? 0}
          nearZero={config.cero ?? false}
          actual={config.reales}
          forecast={config.pronostico}
          scale={config.escala}
          seed={seed}
        />
      );
    case 'pinball-crps':
      return (
        <PinballView
          title={title}
          tau={config.tau ?? 0.9}
          quantileForecast={config.cuantil ?? 120}
          mean={config.media ?? 100}
          sd={config.desviacion ?? 15}
          observed={config.observado ?? 110}
        />
      );
    case 'origen-deslizante':
      return (
        <RollingOriginView
          title={title}
          initial={config.inicio ?? 24}
          horizon={config.horizonte ?? 6}
          fixed={config.fija ?? false}
          seed={seed}
        />
      );
    case 'backtesting':
      return (
        <BacktestView
          title={title}
          mode={config.prueba ?? 'var'}
          tails={config.colas ?? 'normal'}
          variants={config.variantes ?? 20}
          violations={config.violaciones}
          seed={seed}
        />
      );
    case 'fuga-temporal':
      return <LeakView title={title} leaky={config.centrado ?? false} seed={seed} />;
    case 'jerarquico':
      return (
        <HierarchyView
          title={title}
          method={config.metodo ?? 'ols'}
          noise={config.ruido ?? 3}
          base={config.base}
          seed={seed}
        />
      );
    case 'croston':
      return (
        <CrostonView
          title={title}
          probability={config.probabilidad ?? 0.25}
          alpha={config.alpha ?? 0.2}
          sba={config.sba ?? false}
          data={config.datos}
          initial={config.inicial}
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
