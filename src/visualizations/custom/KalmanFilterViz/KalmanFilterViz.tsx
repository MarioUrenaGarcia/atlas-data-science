import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { ChangePointView } from './ChangePointView.tsx';
import { DlmView } from './DlmView.tsx';
import { GainView } from './GainView.tsx';
import { LocalLevelView } from './LocalLevelView.tsx';
import { ObservedArView } from './ObservedArView.tsx';
import { RegimeView } from './RegimeView.tsx';
import type { KalmanFilterVizConfig } from './schema.ts';
import { SmootherView } from './SmootherView.tsx';
import { TrackingFilterView } from './TrackingFilterView.tsx';
import { TrendView } from './TrendView.tsx';

/** The Kalman filter and the state-space models built on it, one view per mode. */
export default function KalmanFilterViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as KalmanFilterVizConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'seguimiento':
      return (
        <TrackingFilterView
          title={title}
          processNoise={config.q ?? 0.02}
          measurementNoise={config.r ?? 2}
          gap={config.hueco ?? false}
          seed={seed}
        />
      );
    case 'ganancia':
      return (
        <GainView
          title={title}
          q={config.q ?? 1}
          r={config.r ?? 4}
          p0={config.p0 ?? 50}
          previous={config.previa ?? 10}
          measurement={config.medicion ?? 13}
        />
      );
    case 'suavizador':
      return (
        <SmootherView
          title={title}
          q={config.q ?? 1}
          r={config.r ?? 4}
          gap={config.hueco ?? false}
          seed={seed}
        />
      );
    case 'nivel-local':
      return <LocalLevelView title={title} q={config.q ?? 0.25} seed={seed} />;
    case 'tendencia-local':
      return (
        <TrendView
          title={title}
          noise={config.ruido ?? 0.5}
          levelVar={config.varianzaNivel ?? 0.05}
          slopeVar={config.varianzaPendiente ?? 0.005}
          finalState={config.estadoFinal}
          seed={seed}
        />
      );
    case 'lineal-dinamico':
      return (
        <DlmView
          title={title}
          evolution={config.evolucion ?? 0.01}
          beta0={config.beta0 ?? 2}
          variance0={config.varianza0 ?? 0.04}
          first={config.primera}
          seed={seed}
        />
      );
    case 'cambio-de-regimen':
      return (
        <RegimeView
          title={title}
          stay1={config.p11 ?? 0.95}
          stay2={config.p22 ?? 0.8}
          separation={config.separacion ?? 1.5}
          prior={config.previa}
          firstObservation={config.primera}
          seed={seed}
        />
      );
    case 'puntos-de-cambio':
      return (
        <ChangePointView
          title={title}
          method={config.metodo ?? 'cusum'}
          shift={config.cambio ?? 1}
          threshold={config.h ?? 5}
          penalty={config.beta ?? 12}
          data={config.datos}
          reference={config.referencia}
          slack={config.holgura}
          seed={seed}
        />
      );
    case 'ar-observado':
      return (
        <ObservedArView
          title={title}
          phi={config.phi ?? 0.8}
          q={config.q ?? 1}
          r={config.r ?? 4}
          seed={seed}
        />
      );
  }
}
