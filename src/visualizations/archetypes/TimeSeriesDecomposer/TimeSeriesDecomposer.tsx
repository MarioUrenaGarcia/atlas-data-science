import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { AutocovarianceView } from './AutocovarianceView.tsx';
import { ClassicalView } from './ClassicalView.tsx';
import { ComponentsView } from './ComponentsView.tsx';
import { CorrelogramView } from './CorrelogramView.tsx';
import { DifferencingView } from './DifferencingView.tsx';
import { HodrickPrescottView } from './HodrickPrescottView.tsx';
import { LagView } from './LagView.tsx';
import { MovingAverageView } from './MovingAverageView.tsx';
import { PortmanteauView } from './PortmanteauView.tsx';
import { RandomWalkView } from './RandomWalkView.tsx';
import { SavitzkyGolayView } from './SavitzkyGolayView.tsx';
import type { TimeSeriesDecomposerConfig } from './schema.ts';
import { SeasonalPlotsView } from './SeasonalPlotsView.tsx';
import { SeriesView } from './SeriesView.tsx';
import { StationarityView } from './StationarityView.tsx';
import { StlView } from './StlView.tsx';
import { VarianceView } from './VarianceView.tsx';
import { WhiteNoiseView } from './WhiteNoiseView.tsx';
import { X13View } from './X13View.tsx';
import { ArchView } from './ArchView.tsx';
import { GarchView } from './GarchView.tsx';
import { HeteroskedasticityView } from './HeteroskedasticityView.tsx';
import { NewsImpactView } from './NewsImpactView.tsx';
import { ReturnsView } from './ReturnsView.tsx';
import { ShortfallView } from './ShortfallView.tsx';
import { StochasticVolatilityView } from './StochasticVolatilityView.tsx';
import { StylizedFactsView } from './StylizedFactsView.tsx';
import { ValueAtRiskView } from './ValueAtRiskView.tsx';

/** Time series and their parts: components, decompositions, transformations and dependence. */
export default function TimeSeriesDecomposer({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as TimeSeriesDecomposerConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'serie':
      return (
        <SeriesView
          title={title}
          data={config.datos}
          shuffled={config.revuelta ?? false}
          weekly={config.semanal ?? false}
          seed={seed}
        />
      );
    case 'componentes':
      return (
        <ComponentsView
          title={title}
          initial={{
            trend: config.tendencia ?? true,
            seasonal: config.estacionalidad ?? true,
            cycle: config.ciclo ?? true,
            noise: config.ruido ?? true,
            slope: config.pendiente ?? 0.6,
            amplitude: config.amplitud ?? 25,
            cycleMonths: config.duracionCiclo ?? 54,
            noiseSd: config.desviacion ?? 3,
          }}
          seed={seed}
        />
      );
    case 'clasica':
      return (
        <ClassicalView
          title={title}
          type={config.tipo ?? 'aditiva'}
          data={config.datos}
          period={config.periodo}
          growing={config.creciente ?? true}
          seed={seed}
        />
      );
    case 'stl':
      return (
        <StlView
          title={title}
          window={config.ventana ?? 7}
          robust={config.robusta ?? false}
          outlier={config.atipico ?? false}
          pattern={config.patron ?? 'salto'}
          noise={config.ruido ?? true}
          seed={seed}
        />
      );
    case 'x13':
      return (
        <X13View
          title={title}
          easter={config.pascua ?? true}
          outlier={config.atipico ?? true}
          seed={seed}
        />
      );
    case 'ruido-blanco':
      return (
        <WhiteNoiseView
          title={title}
          spread={config.desviacion ?? 1}
          length={config.n ?? 200}
          dice={config.distribucion === 'dados'}
          seed={seed}
        />
      );
    case 'caminata':
      return (
        <RandomWalkView
          title={title}
          drift={config.deriva ?? 0}
          horizon={config.tiempo ?? 100}
          signSteps={config.paso !== 'normal'}
          seed={seed}
        />
      );
    case 'estacionariedad':
      return (
        <StationarityView
          title={title}
          process={config.proceso ?? 'ar1'}
          phi={config.phi ?? 0.6}
          seed={seed}
        />
      );
    case 'diferenciacion':
      return (
        <DifferencingView
          title={title}
          seasonal={false}
          order={config.orden ?? 1}
          kind={config.serie ?? 'caminata'}
          addOrdinary={false}
          fixedSeason={false}
          data={config.datos}
          seed={seed}
        />
      );
    case 'diferenciacion-estacional':
      return (
        <DifferencingView
          title={title}
          seasonal
          order={0}
          kind="ruido"
          addOrdinary={config.ordinaria ?? false}
          fixedSeason={config.fija ?? false}
          data={config.datos}
          period={config.periodo}
          seed={seed}
        />
      );
    case 'varianza':
      return <VarianceView title={title} lambda={config.lambda ?? 0} seed={seed} />;
    case 'rezagos':
      return (
        <LagView
          title={title}
          data={config.datos}
          lag={config.k ?? 12}
          polynomial={config.polinomio}
          seed={seed}
        />
      );
    case 'autocovarianza':
      return (
        <AutocovarianceView
          title={title}
          data={config.datos}
          lag={config.rezago ?? 1}
          kind={config.serie ?? 'ar1'}
          seed={seed}
        />
      );
    case 'correlograma':
      return (
        <CorrelogramView
          title={title}
          kind={config.serie ?? 'estacional'}
          lags={config.rezagos ?? 30}
          length={config.n ?? 120}
          seed={seed}
        />
      );
    case 'portmanteau':
      return (
        <PortmanteauView
          title={title}
          variant={config.variante ?? 'ljung-box'}
          kind={config.serie ?? 'ar1'}
          phi={config.phi ?? 0.3}
          length={config.n ?? 100}
          lags={config.h ?? 10}
          compare={config.comparar ?? false}
          given={config.autocorrelaciones}
          seed={seed}
        />
      );
    case 'promedio-movil':
      return (
        <MovingAverageView
          title={title}
          kind={config.tipo}
          window={config.k ?? (config.tipo === 'centrado' ? 12 : 7)}
          scheme={config.pesos ?? 'lineales'}
          series={config.serie ?? (config.tipo === 'centrado' ? 'estacional' : 'salto')}
          compare={config.comparar ?? false}
          data={config.datos}
          seed={seed}
        />
      );
    case 'hodrick-prescott':
      return (
        <HodrickPrescottView
          title={title}
          lambda={config.lambda ?? 1600}
          series={config.serie ?? 'economia'}
          data={config.datos}
          seed={seed}
        />
      );
    case 'savitzky-golay':
      return (
        <SavitzkyGolayView
          title={title}
          half={config.k ?? 4}
          degree={config.grado ?? 2}
          data={config.datos}
          seed={seed}
        />
      );
    case 'rendimientos':
      return (
        <ReturnsView
          title={title}
          volatility={config.volatilidad ?? 2}
          data={config.precios}
          seed={seed}
        />
      );
    case 'hechos-estilizados':
      return <StylizedFactsView title={title} clustered={config.garch ?? true} seed={seed} />;
    case 'heterocedasticidad':
      return (
        <HeteroskedasticityView
          title={title}
          persistence={config.persistencia ?? 0.95}
          active={config.activa ?? true}
          seed={seed}
        />
      );
    case 'arch':
      return (
        <ArchView
          title={title}
          omega={config.omega ?? 0.2}
          alpha={config.alpha ?? 0.5}
          seed={seed}
        />
      );
    case 'garch':
      return (
        <GarchView
          title={title}
          omega={config.omega ?? 0.02}
          alpha={config.alpha ?? 0.08}
          beta={config.beta ?? 0.9}
          previousVariance={config.varianzaPrevia}
          previousShock={config.choquePrevio}
          seed={seed}
        />
      );
    case 'egarch':
      return (
        <NewsImpactView
          title={title}
          model="egarch"
          alpha={config.alpha ?? 0.15}
          gamma={config.gamma ?? -0.08}
          beta={config.beta ?? 0.97}
          seed={seed}
        />
      );
    case 'gjr-garch':
      return (
        <NewsImpactView
          title={title}
          model="gjr"
          alpha={config.alpha ?? 0.03}
          gamma={config.gamma ?? 0.1}
          beta={config.beta ?? 0.9}
          seed={seed}
        />
      );
    case 'volatilidad-estocastica':
      return (
        <StochasticVolatilityView
          title={title}
          phi={config.phi ?? 0.95}
          sigmaEta={config.sigmaEta ?? 0.2}
          seed={seed}
        />
      );
    case 'valor-en-riesgo':
      return (
        <ValueAtRiskView
          title={title}
          position={config.posicion ?? 10}
          volatility={config.volatilidad ?? 1.5}
          level={config.nivel ?? 0.99}
          horizon={config.horizonte ?? 1}
          seed={seed}
        />
      );
    case 'deficit-esperado':
      return (
        <ShortfallView
          title={title}
          distribution={config.distribucion ?? 'normal'}
          level={config.nivel ?? 0.975}
          volatility={config.volatilidad ?? 1.5}
        />
      );
    case 'graficas-estacionales':
      return <SeasonalPlotsView title={title} plot={config.vista ?? 'estacional'} seed={seed} />;
  }
}
