import { defaultSeed } from '../../core/defaultSeed.ts';
import { useSeed } from '../../core/useSeededRandom.ts';
import type { VisualizationProps } from '../../types.ts';
import { ContingencyView } from './ContingencyView.tsx';
import { DualityView } from './DualityView.tsx';
import { EffectView } from './EffectView.tsx';
import { NeymanPearsonView } from './NeymanPearsonView.tsx';
import { NormalityView } from './NormalityView.tsx';
import { PracticalView } from './PracticalView.tsx';
import { PowerCurveView } from './PowerCurveView.tsx';
import { PowerView } from './PowerView.tsx';
import { PValueView } from './PValueView.tsx';
import { ReplicationView } from './ReplicationView.tsx';
import type { HypothesisTestVizConfig } from './schema.ts';
import { TostView } from './TostView.tsx';
import { TrinityView } from './TrinityView.tsx';
import { TTestView } from './TTestView.tsx';
import { VarianceTestView } from './VarianceTestView.tsx';
import { WilksView } from './WilksView.tsx';

/** Hypothesis tests: null and alternative distributions, errors, power, power curves and p-values. */
export default function HypothesisTestViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as HypothesisTestVizConfig;
  const seed = useSeed(defaultSeed(conceptId, 'semilla' in config ? config.semilla : undefined));
  switch (config.modo) {
    case 'potencia':
      return (
        <PowerView
          title={title}
          effect={config.efecto ?? 0.5}
          n={config.n ?? 16}
          alpha={config.alfa ?? 0.05}
          alternative={config.colas ?? 'dos-colas'}
          truth={config.verdad ?? 'alternativa'}
          seed={seed}
        />
      );
    case 'curva-potencia':
      return (
        <PowerCurveView
          title={title}
          n={config.n ?? 16}
          alpha={config.alfa ?? 0.05}
          alternative={config.colas ?? 'dos-colas'}
        />
      );
    case 'valor-p':
      return (
        <PValueView
          title={title}
          effect={config.efecto ?? 0}
          n={config.n ?? 25}
          alternative={config.colas ?? 'dos-colas'}
          seed={seed}
        />
      );
    case 'dualidad':
      return (
        <DualityView
          title={title}
          n={config.n ?? 20}
          mu={config.mu ?? 100}
          sigma={config.sigma ?? 15}
          level={config.nivel ?? 0.95}
          seed={seed}
        />
      );
    case 'equivalencia':
      return (
        <TostView
          title={title}
          difference={config.diferencia ?? 0.2}
          margin={config.margen ?? 1}
          n={config.n ?? 30}
          sigma={config.sigma ?? 2}
          seed={seed}
        />
      );
    case 'efecto':
      return <EffectView title={title} d={config.d ?? 0.5} n={config.n ?? 10} seed={seed} />;
    case 'trinidad':
      return <TrinityView title={title} n={config.n ?? 20} successes={config.exitos ?? 6} />;
    case 'wilks':
      return (
        <WilksView
          title={title}
          n={config.n ?? 10}
          lambda={config.lambda ?? 2}
          groups={config.grupos ?? 1}
          seed={seed}
        />
      );
    case 'neyman-pearson':
      return <NeymanPearsonView title={title} delta={config.delta ?? 0.5} n={config.n ?? 10} />;
    case 't':
      return (
        <TTestView
          title={title}
          kind={config.prueba ?? 'una-muestra'}
          n1={config.n1 ?? 12}
          n2={config.n2 ?? 12}
          difference={config.diferencia ?? 0.8}
          sigma1={config.sigma1 ?? 1}
          sigma2={config.sigma2 ?? 1}
          correlation={config.correlacion ?? 0.7}
          seed={seed}
        />
      );
    case 'conteos':
      return (
        <ContingencyView
          title={title}
          test={config.prueba}
          n={config.n ?? 60}
          effect={config.efecto ?? 0}
          seed={seed}
        />
      );
    case 'normalidad':
      return (
        <NormalityView
          title={title}
          shape={config.poblacion ?? 'normal'}
          n={config.n ?? 30}
          highlight={config.resaltar ?? 'shapiro-wilk'}
          seed={seed}
        />
      );
    case 'varianzas':
      return (
        <VarianceTestView
          title={title}
          groups={config.grupos ?? 3}
          n={config.n ?? 15}
          ratio={config.razon ?? 1}
          shape={config.poblacion ?? 'normal'}
          highlight={config.resaltar ?? 'levene'}
          seed={seed}
        />
      );
    case 'replicacion':
      return (
        <ReplicationView
          title={title}
          mode={config.escenario}
          outcomes={config.resultados ?? 3}
          nMax={config.nMaximo ?? 100}
          optionalStopping={config.parada ?? true}
          priorTrue={config.previa ?? 0.1}
          effect={config.efecto ?? 0.5}
          n={config.n ?? 20}
          seed={seed}
        />
      );
    case 'practica':
      return (
        <PracticalView
          title={title}
          d={config.d ?? 0.03}
          relevant={config.relevante ?? 0.2}
          seed={seed}
        />
      );
  }
}
