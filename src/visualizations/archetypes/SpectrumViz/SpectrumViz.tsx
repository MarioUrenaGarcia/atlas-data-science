import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { AliasView } from './AliasView.tsx';
import { CwtView } from './CwtView.tsx';
import { DftView } from './DftView.tsx';
import { FftView } from './FftView.tsx';
import { FilterView } from './FilterView.tsx';
import { HaarView } from './HaarView.tsx';
import { PeriodogramView } from './PeriodogramView.tsx';
import { PsdView } from './PsdView.tsx';
import type { SpectrumVizConfig } from './schema.ts';
import { SpectrogramView } from './SpectrogramView.tsx';
import { WienerView } from './WienerView.tsx';
import { WindowView } from './WindowView.tsx';

/** A signal in time and its spectrum, linked: Fourier transforms, spectral estimation, filters and wavelets. */
export default function SpectrumViz({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as SpectrumVizConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'dft':
      return (
        <DftView
          title={title}
          waves={(
            config.ondas ?? [
              { ciclos: 5, amplitud: 1 },
              { ciclos: 12, amplitud: 0.5 },
            ]
          ).map((w) => ({ cycles: w.ciclos, amplitude: w.amplitud }))}
          noise={config.ruido ?? 0.3}
          data={config.datos}
          seed={seed}
        />
      );
    case 'fft':
      return (
        <FftView
          title={title}
          data={config.datos ?? [1, 2, 3, 4, 4, 3, 2, 1]}
          exponent={config.exponente ?? 10}
        />
      );
    case 'densidad-espectral':
      return <PsdView title={title} ar={config.ar ?? [1.2, -0.7]} seed={seed} />;
    case 'periodograma':
      return (
        <PeriodogramView
          title={title}
          series={config.serie ?? 'ar2'}
          length={config.n ?? 256}
          span={config.suavizado ?? 3}
          seed={seed}
        />
      );
    case 'wiener-khinchin':
      return (
        <WienerView
          title={title}
          process={config.proceso ?? 'ar1'}
          coefficient={config.coeficiente ?? 0.7}
        />
      );
    case 'ventanas':
      return (
        <WindowView
          title={title}
          window={config.ventana ?? 'rectangular'}
          weakCycles={config.ciclosDebil ?? 16}
          weakAmplitude={config.amplitudDebil ?? 0.02}
        />
      );
    case 'aliasing':
      return (
        <AliasView
          title={title}
          frequency={config.frecuencia ?? 0.8}
          sampling={config.muestreo ?? 1}
        />
      );
    case 'filtros':
      return (
        <FilterView
          title={title}
          kind={config.tipo ?? 'pasa-bajas'}
          low={config.bajo ?? 0.03}
          high={config.alto ?? 0.07}
          length={config.terminos ?? 5}
          seed={seed}
        />
      );
    case 'wavelets':
      return (
        <HaarView title={title} threshold={config.umbral ?? 0.3} data={config.datos} seed={seed} />
      );
    case 'wavelet-continua':
      return <CwtView title={title} signal={config.senal ?? 'aceleracion'} seed={seed} />;
    case 'espectrograma':
      return (
        <SpectrogramView
          title={title}
          signal={config.senal ?? 'barrido'}
          window={config.ventana ?? 256}
          hop={config.salto ?? 128}
          seed={seed}
        />
      );
  }
}
