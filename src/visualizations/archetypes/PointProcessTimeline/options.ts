/** Interarrival laws offered by the renewal and inspection views, from regular to bursty. */
export const INTERARRIVAL_OPTIONS = [
  { value: 'casi-constante', label: 'Casi constante (CV 0.06)' },
  { value: 'gamma', label: 'Gamma de forma 4 (CV 0.5)' },
  { value: 'uniforme', label: 'Uniforme en [0, 2μ] (CV 0.58)' },
  { value: 'exponencial', label: 'Exponencial (CV 1, Poisson)' },
  { value: 'lognormal', label: 'Lognormal (CV 2, en ráfagas)' },
] as const;
