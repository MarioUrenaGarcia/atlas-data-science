import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { ArimaView } from './ArimaView.tsx';
import { CointegrationView } from './CointegrationView.tsx';
import { CrossCorrelationView } from './CrossCorrelationView.tsx';
import { EngleGrangerView } from './EngleGrangerView.tsx';
import { FevdView } from './FevdView.tsx';
import { GrangerView } from './GrangerView.tsx';
import { ImpulseView } from './ImpulseView.tsx';
import { JohansenView } from './JohansenView.tsx';
import { VarmaView } from './VarmaView.tsx';
import { VarView } from './VarView.tsx';
import { VecmView } from './VecmView.tsx';
import { BoxJenkinsView } from './BoxJenkinsView.tsx';
import { CorrelationView } from './CorrelationView.tsx';
import { CriteriaView } from './CriteriaView.tsx';
import { EstimationView } from './EstimationView.tsx';
import { IdentificationView } from './IdentificationView.tsx';
import { KpssView } from './KpssView.tsx';
import { LongMemoryView } from './LongMemoryView.tsx';
import { ModelView } from './ModelView.tsx';
import { ResidualsView } from './ResidualsView.tsx';
import { RootsView } from './RootsView.tsx';
import { SarimaView } from './SarimaView.tsx';
import type { ArmaGeneratorConfig } from './schema.ts';
import { UnitRootView } from './UnitRootView.tsx';

/** Rows of a 2 x 2 matrix from its four entries [a11, a12, a21, a22]. */
function toMatrix(entries: readonly number[] | undefined, fallback: readonly number[]): number[][] {
  const v = entries ?? fallback;
  return [
    [v[0] ?? 0, v[1] ?? 0],
    [v[2] ?? 0, v[3] ?? 0],
  ];
}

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
    case 'ar':
    case 'ma':
    case 'arma':
      return (
        <ModelView
          title={title}
          kind={config.modo}
          ar={config.ar ?? (config.modo === 'ma' ? [] : [0.6])}
          ma={config.ma ?? (config.modo === 'ar' ? [] : [0.6])}
          constant={config.constante ?? 0}
          length={config.n ?? 200}
          seed={seed}
        />
      );
    case 'raices':
      return <RootsView title={title} ar={config.ar ?? [1.2, -0.5]} ma={config.ma ?? []} />;
    case 'arima':
      return (
        <ArimaView
          title={title}
          d={config.d ?? 1}
          phi={config.phi ?? 0.5}
          theta={config.theta ?? 0}
          drift={config.constante ?? 0}
          data={config.datos}
          seed={seed}
        />
      );
    case 'sarima':
      return (
        <SarimaView
          title={title}
          theta={config.theta ?? -0.4}
          seasonal={config.thetaEstacional ?? -0.6}
          seed={seed}
        />
      );
    case 'identificacion':
      return (
        <IdentificationView
          title={title}
          model={config.modelo}
          length={config.n ?? 200}
          seed={seed}
        />
      );
    case 'criterios':
    case 'auto-arima':
      return (
        <CriteriaView
          title={title}
          stepwise={config.modo === 'auto-arima'}
          model={config.modelo ?? 1}
          length={config.n ?? 200}
          criterion={config.criterio ?? 'aicc'}
          seed={seed}
        />
      );
    case 'residuos':
      return (
        <ResidualsView
          title={title}
          model={config.modelo ?? 1}
          p={config.p ?? 1}
          q={config.q ?? 0}
          length={config.n ?? 150}
          seed={seed}
        />
      );
    case 'estimacion':
      return (
        <EstimationView
          title={title}
          phi={config.phi ?? 0.6}
          theta={config.theta ?? 0.4}
          length={config.n ?? 200}
          seed={seed}
        />
      );
    case 'box-jenkins':
      return (
        <BoxJenkinsView
          title={title}
          phi={config.phi ?? 0.5}
          length={config.n ?? 120}
          seed={seed}
        />
      );
    case 'arfima':
    case 'hurst':
      return (
        <LongMemoryView
          title={title}
          hurst={config.modo === 'hurst'}
          d={config.d ?? 0.3}
          seed={seed}
        />
      );
    case 'var':
      return (
        <VarView
          title={title}
          matrix={toMatrix(config.matriz, [0.5, 0.2, 0.4, 0.3])}
          last={config.ultimo}
          seed={seed}
        />
      );
    case 'granger':
      return (
        <GrangerView
          title={title}
          xToY={config.xHaciaY ?? 0.3}
          yToX={config.yHaciaX ?? 0}
          length={config.n ?? 200}
          seed={seed}
        />
      );
    case 'impulso-respuesta':
      return (
        <ImpulseView
          title={title}
          matrix={toMatrix(config.matriz, [0.5, 0, 0.4, 0.3])}
          rho={config.rho ?? 0.5}
          shock={config.choque ?? 1}
          ordering={config.orden ?? '12'}
        />
      );
    case 'descomposicion-varianza':
      return (
        <FevdView
          title={title}
          matrix={toMatrix(config.matriz, [0.5, 0, 0.6, 0.3])}
          rho={config.rho ?? 0}
          ordering={config.orden ?? '12'}
        />
      );
    case 'correlacion-cruzada':
      return (
        <CrossCorrelationView
          title={title}
          delay={config.retraso ?? 3}
          phi={config.phi ?? 0.8}
          independent={config.independiente ?? false}
          length={config.n ?? 200}
          seed={seed}
        />
      );
    case 'cointegracion':
      return (
        <CointegrationView
          title={title}
          beta={config.beta ?? 1}
          rho={config.rho ?? 0.7}
          cointegrated={config.cointegradas ?? true}
          length={config.n ?? 200}
          seed={seed}
        />
      );
    case 'engle-granger':
      return (
        <EngleGrangerView
          title={title}
          cointegrated={config.cointegradas ?? true}
          length={config.n ?? 200}
          seed={seed}
        />
      );
    case 'johansen':
      return (
        <JohansenView title={title} rank={config.rango ?? 1} length={config.n ?? 200} seed={seed} />
      );
    case 'vecm':
      return (
        <VecmView
          title={title}
          alpha1={config.alfa1 ?? -0.3}
          alpha2={config.alfa2 ?? 0.1}
          start={config.inicio}
          noise={config.ruido ?? !config.inicio}
          seed={seed}
        />
      );
    case 'varma':
      return <VarmaView title={title} ar={config.a ?? 0.5} ma={config.m ?? 0.8} seed={seed} />;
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
