import { ChessComGame } from "@/types/chess";
import type { GameAccuracy } from "@shared/stockfish";

export interface AccuracySummary {
  games: number;
  overall: number | null;
  wins: number | null;
  draws: number | null;
  losses: number | null;
}

const average = (values: number[]) =>
  values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;

const isHeroWhite = (game: ChessComGame) =>
  game.white.username.toLowerCase() === game.hero.toLowerCase();

/** Average the player's accuracy; games without one are left out */
export function summarizeAccuracy(
  games: ChessComGame[],
  getAccuracy: (
    game: ChessComGame
  ) => { white: number | null; black: number | null } | undefined
): AccuracySummary {
  const byResult: Record<string, number[]> = { win: [], draw: [], loss: [] };
  for (const game of games) {
    const color = isHeroWhite(game) ? "white" : "black";
    const accuracy = getAccuracy(game)?.[color];
    if (accuracy != null) byResult[game[color].result]?.push(accuracy);
  }
  const all = Object.values(byResult).flat();
  return {
    games: all.length,
    overall: average(all),
    wins: average(byResult.win),
    draws: average(byResult.draw),
    losses: average(byResult.loss),
  };
}

/** The player's average accuracy at each move of the game */
export function accuracyByMoveNumber(
  games: ChessComGame[],
  results: ReadonlyMap<string, GameAccuracy>
): { moveNumber: number; accuracy: number }[] {
  const byMove: number[][] = [];
  let analyzed = 0;
  for (const game of games) {
    const result = results.get(game.url);
    if (!result) continue;
    analyzed++;
    for (let i = isHeroWhite(game) ? 0 : 1; i < result.moves.length; i += 2) {
      (byMove[Math.floor(i / 2)] ??= []).push(result.moves[i]);
    }
  }
  // Few games get very long: leave out averages of just a handful of them
  const minGames = Math.max(3, analyzed * 0.05);
  return byMove
    .map((values, i) => ({ moveNumber: i + 1, values }))
    .filter(({ values }) => values.length >= minGames)
    .map(({ moveNumber, values }) => ({
      moveNumber,
      accuracy: average(values)!,
    }));
}
