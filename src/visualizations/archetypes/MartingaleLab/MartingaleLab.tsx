import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { AzumaView } from './AzumaView.tsx';
import { DoobView } from './DoobView.tsx';
import { DoublingView } from './DoublingView.tsx';
import { DriftView } from './DriftView.tsx';
import { FairGameView } from './FairGameView.tsx';
import { MaximalView } from './MaximalView.tsx';
import { PolyaView } from './PolyaView.tsx';
import type { MartingaleLabConfig } from './schema.ts';
import { StoppingView } from './StoppingView.tsx';

/**
 * Martingales simulated as games: fair, favorable and unfavorable games,
 * Doob martingales that reveal information, stopping rules, maximal and
 * concentration inequalities, the Polya urn and the doubling strategy.
 */
export default function MartingaleLab({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as MartingaleLabConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  switch (config.modo) {
    case 'juego-justo':
      return <FairGameView title={title} config={config} seed={seed} />;
    case 'sub-super':
      return <DriftView title={title} config={config} seed={seed} />;
    case 'doob':
      return <DoobView key={config.fuente} title={title} config={config} seed={seed} />;
    case 'paro-opcional':
      return <StoppingView key={config.regla} title={title} config={config} seed={seed} />;
    case 'maximal':
      return <MaximalView title={title} config={config} seed={seed} />;
    case 'polya':
      return <PolyaView title={title} config={config} seed={seed} />;
    case 'azuma':
      return <AzumaView title={title} config={config} seed={seed} />;
    case 'doblar':
      return <DoublingView title={title} config={config} seed={seed} />;
  }
}
