import { Chess } from "chess.js";
import { ChessComGame, OpeningStats } from "@/types/chess";
import ecoA from "@assets/ecoA.json?url";
import ecoB from "@assets/ecoB.json?url";
import ecoC from "@assets/ecoC.json?url";
import ecoD from "@assets/ecoD.json?url";
import ecoE from "@assets/ecoE.json?url";

interface EcoOpening {
  src: string;
  eco: string;
  moves: string;
  name: string;
  scid?: string;
  eco_wiki?: string;
  chessGraph?: string;
  icsbot?: string;
  aliases?: Record<string, string>;
}

const MAX_OPENING_PLIES = 20;
// Longest stretch of work before letting the browser update the page
const MAX_BLOCKING_MS = 30;

/**
 * Get the first moves of a PGN without replaying the whole game
 */
function getOpeningMoves(pgn: string): string[] {
  const moveText = pgn.slice(Math.max(pgn.search(/\n\s*\n/), 0));
  return moveText
    .replace(/\{[^}]*\}/g, " ")
    .split(/\s+/)
    .map(token => token.replace(/^\d+\.+/, ""))
    .filter(token => token && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token))
    .slice(0, MAX_OPENING_PLIES);
}

export class OpeningAnalyzer {
  private openingCache = new WeakMap<ChessComGame, EcoOpening | null>();
  private ecoData: Record<string, EcoOpening> = {};
  private loading: Promise<void> | null = null;

  loadEcoData(): Promise<void> {
    this.loading ??= Promise.all(
      [ecoA, ecoB, ecoC, ecoD, ecoE].map(async url => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
        return response.json();
      })
    ).then(
      files => {
        this.ecoData = Object.assign({}, ...files);
      },
      error => {
        this.loading = null; // Allow trying again
        throw error;
      }
    );
    return this.loading;
  }

  /**
   * Find opening from FEN position
   */
  findOpening(fen: string): EcoOpening | null {
    return this.ecoData[fen] || null;
  }

  /**
   * Detect opening from game moves
   */
  detectOpening(pgn: string): EcoOpening | null {
    const chess = new Chess();

    try {
      // Try to find opening by going through moves
      let lastFoundOpening: EcoOpening | null = null;

      for (const move of getOpeningMoves(pgn)) {
        chess.move(move);
        const fen = chess.fen();
        const opening = this.findOpening(fen);

        if (opening) {
          lastFoundOpening = opening;
        }
      }

      return lastFoundOpening;
    } catch (error) {
      console.error("Error detecting opening:", error);
      return null;
    }
  }

  private getOpening(game: ChessComGame): EcoOpening | null {
    let opening = this.openingCache.get(game);
    if (opening === undefined) {
      opening = this.detectOpening(game.pgn);
      this.openingCache.set(game, opening);
    }
    return opening;
  }

  /**
   * Analyze openings from a list of games, pausing regularly to keep the page
   * responsive and report the progress (0 to 1). Returns null if cancelled.
   */
  async analyzeOpenings(
    games: ChessComGame[],
    isCancelled: () => boolean,
    onProgress: (progress: number) => void
  ): Promise<OpeningStats[] | null> {
    const openingMap: Record<
      string,
      {
        games: number;
        wins: number;
        losses: number;
        draws: number;
        totalAccuracy: number;
        gamesWithAccuracy: number;
        eco: string;
        name: string;
      }
    > = {};

    let sliceStart = performance.now();
    for (let index = 0; index < games.length; index++) {
      const game = games[index];
      if (performance.now() - sliceStart > MAX_BLOCKING_MS) {
        await new Promise(resolve => setTimeout(resolve, 0));
        if (isCancelled()) return null;
        onProgress(index / games.length);
        sliceStart = performance.now();
      }

      const opening = this.getOpening(game);

      if (!opening) continue;

      const key = opening.eco;
      const isWhite =
        game.white.username.toLowerCase() === game.hero.toLowerCase();
      const playerResult = isWhite ? game.white.result : game.black.result;
      const accuracy = isWhite
        ? game.accuracies?.white
        : game.accuracies?.black;

      if (!openingMap[key]) {
        openingMap[key] = {
          games: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          totalAccuracy: 0,
          gamesWithAccuracy: 0,
          eco: opening.eco,
          name: opening.name,
        };
      }

      openingMap[key].games++;

      if (playerResult === "win") {
        openingMap[key].wins++;
      } else if (playerResult === "loss") {
        openingMap[key].losses++;
      } else {
        openingMap[key].draws++;
      }

      if (accuracy !== undefined) {
        openingMap[key].totalAccuracy += accuracy;
        openingMap[key].gamesWithAccuracy++;
      }
    }

    return Object.values(openingMap)
      .map(data => ({
        eco: data.eco,
        name: data.name,
        games: data.games,
        wins: data.wins,
        losses: data.losses,
        draws: data.draws,
        winRate: (data.wins / data.games) * 100,
        drawRate: (data.draws / data.games) * 100,
        lossRate: (data.losses / data.games) * 100,
        winLossRate: data.losses == 0 ? 100 : (data.wins / data.losses) * 100,
        averageAccuracy:
          data.gamesWithAccuracy > 0
            ? data.totalAccuracy / data.gamesWithAccuracy
            : undefined,
      }))
      .sort((a, b) => b.games - a.games);
  }
}

export const openingAnalyzer = new OpeningAnalyzer();
