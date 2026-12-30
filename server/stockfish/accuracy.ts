import type { GameAccuracy } from "../../shared/stockfish.ts";

/**
 * Move and game accuracy, following the method Lichess documents at
 * https://lichess.org/page/accuracy
 *
 * Evaluations are in centipawns from White's point of view.
 */

const INITIAL_EVAL = 15;
export const MAX_EVAL = 1000;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Chance (0-100) that White wins */
export function winPercent(centipawns: number): number {
  const cp = clamp(centipawns, -MAX_EVAL, MAX_EVAL);
  return 100 / (1 + Math.exp(-0.00368208 * cp));
}

/** Accuracy (0-100) of a move, from the mover's win chances around it */
export function moveAccuracy(before: number, after: number): number {
  if (after >= before) return 100;
  return clamp(
    103.1668 * Math.exp(-0.04354 * (before - after)) - 3.1669,
    0,
    100
  );
}

function standardDeviation(values: number[]): number {
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  return Math.sqrt(
    values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length
  );
}

/** Average of a volatility-weighted mean and a harmonic mean */
function combine(moves: { accuracy: number; weight: number }[]) {
  if (moves.length === 0) return null;
  const totalWeight = moves.reduce((sum, m) => sum + m.weight, 0);
  const weighted =
    moves.reduce((sum, m) => sum + m.accuracy * m.weight, 0) / totalWeight;
  const harmonic =
    moves.length /
    moves.reduce((sum, m) => sum + 1 / Math.max(m.accuracy, 1), 0);
  return (weighted + harmonic) / 2;
}

/** @param evals evaluation after each half-move */
export function gameAccuracy(evals: number[]): GameAccuracy {
  const wins = [INITIAL_EVAL, ...evals].map(winPercent);
  const windowSize = clamp(Math.floor(evals.length / 10), 2, 8);

  const moves = evals.map((_, i) => {
    const isWhite = i % 2 === 0;
    const before = isWhite ? wins[i] : 100 - wins[i];
    const after = isWhite ? wins[i + 1] : 100 - wins[i + 1];
    // Moves count more when the game is volatile around them
    const start = Math.max(0, i + 2 - windowSize);
    const window = wins.slice(start, start + windowSize);
    return {
      isWhite,
      accuracy: moveAccuracy(before, after),
      weight: clamp(standardDeviation(window), 0.5, 12),
    };
  });

  return {
    white: combine(moves.filter(m => m.isWhite)),
    black: combine(moves.filter(m => !m.isWhite)),
    moves: moves.map(m => Math.round(m.accuracy * 10) / 10),
  };
}
