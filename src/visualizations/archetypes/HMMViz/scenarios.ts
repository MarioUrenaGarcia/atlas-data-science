import type { Hmm } from '../../../lib/stochastic/hmm.ts';

export const SCENARIO_IDS = ['casino', 'clima', 'adn'] as const;
export type ScenarioId = (typeof SCENARIO_IDS)[number];

export interface Scenario {
  id: ScenarioId;
  /** Name shown in the selector. */
  label: string;
  /** Names of the hidden states, in the order of the model. */
  states: string[];
  /** Short names of the observation symbols, drawn in the strip. */
  symbols: string[];
  /** Long names of the observation symbols, for readouts and descriptions. */
  symbolNames: string[];
  model: Hmm;
  /**
   * Deliberately wrong starting model for Baum-Welch: same structure, rough
   * guesses, with the states not interchangeable so the labels keep their meaning.
   */
  guess: Hmm;
}

const FAIR_DIE = [1, 1, 1, 1, 1, 1].map((value) => value / 6);
const LOADED_DIE = [0.1, 0.1, 0.1, 0.1, 0.1, 0.5];

/**
 * Three classic hidden Markov models: the dishonest casino that switches
 * between a fair and a loaded die, the weather inferred from a person's daily
 * activity, and CpG islands in a DNA sequence, which emit C and G more often.
 */
export const SCENARIOS: Record<ScenarioId, Scenario> = {
  casino: {
    id: 'casino',
    label: 'Casino con dado cargado',
    states: ['honesto', 'cargado'],
    symbols: ['1', '2', '3', '4', '5', '6'],
    symbolNames: ['1', '2', '3', '4', '5', '6'],
    model: {
      initial: [2 / 3, 1 / 3],
      transition: [
        [0.95, 0.05],
        [0.1, 0.9],
      ],
      emission: [FAIR_DIE, LOADED_DIE],
    },
    guess: {
      initial: [0.5, 0.5],
      transition: [
        [0.8, 0.2],
        [0.2, 0.8],
      ],
      emission: [
        [0.17, 0.17, 0.17, 0.17, 0.16, 0.16],
        [0.15, 0.15, 0.15, 0.15, 0.15, 0.25],
      ],
    },
  },
  clima: {
    id: 'clima',
    label: 'Clima y actividad diaria',
    states: ['soleado', 'lluvioso'],
    symbols: ['C', 'T', 'L'],
    symbolNames: ['caminar', 'ir de tiendas', 'limpiar la casa'],
    model: {
      initial: [0.4, 0.6],
      transition: [
        [0.6, 0.4],
        [0.3, 0.7],
      ],
      emission: [
        [0.6, 0.3, 0.1],
        [0.1, 0.4, 0.5],
      ],
    },
    guess: {
      initial: [0.5, 0.5],
      transition: [
        [0.7, 0.3],
        [0.4, 0.6],
      ],
      emission: [
        [0.5, 0.3, 0.2],
        [0.2, 0.3, 0.5],
      ],
    },
  },
  adn: {
    id: 'adn',
    label: 'Islas CpG en el ADN',
    states: ['fuera de isla', 'isla CpG'],
    symbols: ['A', 'C', 'G', 'T'],
    symbolNames: ['A', 'C', 'G', 'T'],
    model: {
      initial: [0.8, 0.2],
      transition: [
        [0.98, 0.02],
        [0.05, 0.95],
      ],
      emission: [
        [0.3, 0.2, 0.2, 0.3],
        [0.15, 0.35, 0.35, 0.15],
      ],
    },
    guess: {
      initial: [0.5, 0.5],
      transition: [
        [0.9, 0.1],
        [0.1, 0.9],
      ],
      emission: [
        [0.27, 0.23, 0.23, 0.27],
        [0.23, 0.27, 0.27, 0.23],
      ],
    },
  },
};

export const SCENARIO_OPTIONS = SCENARIO_IDS.map((value) => ({
  value,
  label: SCENARIOS[value].label,
}));
