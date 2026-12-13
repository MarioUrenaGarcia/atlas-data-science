import { standardNormalCdf } from '../distributions/index.ts';

export interface OptionInputs {
  /** Current price of the underlying asset. */
  spot: number;
  strike: number;
  /** Continuously compounded risk-free rate. */
  rate: number;
  volatility: number;
  /** Time to maturity in years. */
  maturity: number;
}

function d1d2({ spot, strike, rate, volatility, maturity }: OptionInputs): [number, number] {
  const s = volatility * Math.sqrt(maturity);
  const d1 = (Math.log(spot / strike) + (rate + (volatility * volatility) / 2) * maturity) / s;
  return [d1, d1 - s];
}

/** Black-Scholes price of a European call: S Phi(d1) - K e^{-rT} Phi(d2). */
export function blackScholesCall(inputs: OptionInputs): number {
  if (inputs.maturity <= 0) return Math.max(0, inputs.spot - inputs.strike);
  const [d1, d2] = d1d2(inputs);
  return (
    inputs.spot * standardNormalCdf(d1) -
    inputs.strike * Math.exp(-inputs.rate * inputs.maturity) * standardNormalCdf(d2)
  );
}

/** Black-Scholes price of a European put: K e^{-rT} Phi(-d2) - S Phi(-d1). */
export function blackScholesPut(inputs: OptionInputs): number {
  if (inputs.maturity <= 0) return Math.max(0, inputs.strike - inputs.spot);
  const [d1, d2] = d1d2(inputs);
  return (
    inputs.strike * Math.exp(-inputs.rate * inputs.maturity) * standardNormalCdf(-d2) -
    inputs.spot * standardNormalCdf(-d1)
  );
}

/** Delta of the call, dC/dS = Phi(d1). */
export function blackScholesCallDelta(inputs: OptionInputs): number {
  if (inputs.maturity <= 0) return inputs.spot > inputs.strike ? 1 : 0;
  return standardNormalCdf(d1d2(inputs)[0]);
}

/** The two quantities d1 and d2 of the Black-Scholes formula. */
export function blackScholesD(inputs: OptionInputs): { d1: number; d2: number } {
  const [d1, d2] = d1d2(inputs);
  return { d1, d2 };
}

/** Terminal price under the risk-neutral measure: S e^{(r - sigma^2/2) T + sigma sqrt(T) Z}. */
export function riskNeutralTerminal(inputs: OptionInputs, z: number): number {
  const { spot, rate, volatility, maturity } = inputs;
  return (
    spot *
    Math.exp(
      (rate - (volatility * volatility) / 2) * maturity + volatility * Math.sqrt(maturity) * z,
    )
  );
}

/**
 * Radon-Nikodym derivative dQ/dP on F_T that turns W into a Brownian motion
 * with drift theta: Z_T = exp(theta W_T - theta^2 T / 2).
 */
export function girsanovDensity(theta: number, w: number, t: number): number {
  return Math.exp(theta * w - (theta * theta * t) / 2);
}

export const TERMINAL_IDS = ['indicadora', 'cuadratica', 'rampa'] as const;
export type TerminalId = (typeof TERMINAL_IDS)[number];

/** Terminal condition g of the Feynman-Kac examples. */
export function terminalValue(kind: TerminalId, x: number, level: number): number {
  switch (kind) {
    case 'indicadora':
      return x > level ? 1 : 0;
    case 'cuadratica':
      return x * x;
    case 'rampa':
      return Math.max(0, x - level);
  }
}

/**
 * Solution of du/dt + mu du/dx + (sigma^2 / 2) d^2u/dx^2 - r u = 0 with
 * u(x, T) = g(x), written with tau = T - t. By Feynman-Kac it equals
 * e^{-r tau} E[g(x + mu tau + sigma W_tau)], and for these g the expectation
 * of a normal variable has a closed form.
 */
export function feynmanKacSolution(
  kind: TerminalId,
  x: number,
  tau: number,
  mu: number,
  sigma: number,
  rate: number,
  level: number,
): number {
  const discount = Math.exp(-rate * tau);
  if (tau <= 0) return terminalValue(kind, x, level);
  const m = x + mu * tau;
  const s = sigma * Math.sqrt(tau);
  switch (kind) {
    case 'indicadora':
      return discount * standardNormalCdf((m - level) / s);
    case 'cuadratica':
      return discount * (m * m + s * s);
    case 'rampa': {
      const d = (m - level) / s;
      const phi = Math.exp(-0.5 * d * d) / Math.sqrt(2 * Math.PI);
      return discount * ((m - level) * standardNormalCdf(d) + s * phi);
    }
  }
}
