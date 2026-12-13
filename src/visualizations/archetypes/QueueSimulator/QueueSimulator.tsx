import { defaultSeed } from '../../core/defaultSeed.ts';
import type { VisualizationProps } from '../../types.ts';
import { JacksonView } from './JacksonView.tsx';
import { LittleView } from './LittleView.tsx';
import { MG1View } from './MG1View.tsx';
import type { QueueSimulatorConfig } from './schema.ts';
import { StabilityView } from './StabilityView.tsx';
import { StationView } from './StationView.tsx';

/** Customers simulated by default: enough for the time averages to settle. */
const DEFAULT_CUSTOMERS = 2000;

/**
 * Queues simulated event by event: customers arrive, wait in line and are
 * served, while the time averages of the run are compared with the formulas
 * of the corresponding model.
 */
export default function QueueSimulator({ params, conceptId, title }: VisualizationProps) {
  const config = params as unknown as QueueSimulatorConfig;
  const seed = defaultSeed(conceptId, config.semilla);
  const customers = config.clientes ?? DEFAULT_CUSTOMERS;
  switch (config.modo) {
    case 'kendall':
      return (
        <StationView
          mode="kendall"
          title={title}
          seed={seed}
          customers={customers}
          lambda={config.lambda}
          mu={config.mu}
          servers={config.servidores}
          arrivals={config.llegadas}
          service={config.servicio}
          capacity={config.capacidad}
        />
      );
    case 'mm1':
      return (
        <StationView
          mode="mm1"
          title={title}
          seed={seed}
          customers={customers}
          lambda={config.lambda}
          mu={config.mu}
        />
      );
    case 'mmc':
      return (
        <StationView
          mode="mmc"
          title={title}
          seed={seed}
          customers={customers}
          lambda={config.lambda}
          mu={config.mu}
          servers={config.servidores}
        />
      );
    case 'mminf':
      return (
        <StationView
          mode="mminf"
          title={title}
          seed={seed}
          customers={customers}
          lambda={config.lambda}
          mu={config.mu}
          service={config.servicio}
        />
      );
    case 'mg1':
      return (
        <MG1View
          title={title}
          seed={seed}
          customers={customers}
          lambda={config.lambda}
          mu={config.mu}
          service={config.servicio}
          cv2={config.cv2}
        />
      );
    case 'little':
      return (
        <LittleView
          title={title}
          seed={seed}
          customers={customers}
          lambda={config.lambda}
          mu={config.mu}
          servers={config.servidores}
          arrivals={config.llegadas}
          service={config.servicio}
        />
      );
    case 'estabilidad':
      return (
        <StabilityView
          title={title}
          seed={seed}
          customers={customers}
          lambda={config.lambda}
          mu={config.mu}
          servers={config.servidores}
        />
      );
    case 'jackson':
      return (
        <JacksonView
          title={title}
          seed={seed}
          customers={customers}
          network={config.red}
          lambda={config.lambda}
          feedback={config.retorno}
        />
      );
  }
}
