import { ArchivesResponse, GamesResponse, ChessComGame } from "@/types/chess";

const BASE_URL = "https://api.chess.com/pub";

// The API reports how each side finished; any other non-win code is a loss
const DRAW_RESULTS = new Set([
  "agreed",
  "repetition",
  "stalemate",
  "insufficient",
  "50move",
  "timevsinsufficient",
]);

function normalizeResult(result: string): "win" | "draw" | "loss" {
  if (result === "win") return "win";
  return DRAW_RESULTS.has(result) ? "draw" : "loss";
}

function getPgnHeader(pgn: string, name: string): string | undefined {
  return pgn.match(new RegExp(`\\[${name}\\s+"([^"]*)"\\]`))?.[1];
}

/**
 * Convert a raw API game to the same shape PgnParser produces
 */
export function normalizeGame(
  game: ChessComGame,
  username: string
): ChessComGame {
  return {
    ...game,
    hero: username,
    white: { ...game.white, result: normalizeResult(game.white.result) },
    black: { ...game.black, result: normalizeResult(game.black.result) },
    termination: getPgnHeader(game.pgn, "Termination") ?? "unknown",
    result: getPgnHeader(game.pgn, "Result") ?? "*",
  };
}

/**
 * Do not add custom headers: they would trigger a CORS preflight.
 */
async function request(url: string): Promise<Response> {
  try {
    return await fetch(url);
  } catch {
    // The browser does not say why, but there was no answer at all
    throw new Error(
      "Could not connect to Chess.com. You can still open the players you have saved."
    );
  }
}

export class ChessComApiService {
  /**
   * chess.com allows cross-origin requests, so no proxy is needed.
   */
  private async fetchJson<T>(url: string): Promise<T> {
    const response = await request(url);
    if (!response.ok) {
      throw new Error(`Chess.com returned an error (HTTP ${response.status})`);
    }
    return response.json();
  }

  /**
   * Get list of monthly archives for a player
   */
  async getArchives(username: string): Promise<string[]> {
    const url = `${BASE_URL}/player/${encodeURIComponent(username.toLowerCase())}/games/archives`;
    const response = await request(url);
    if (response.status === 404) {
      throw new Error(
        `Chess.com user "${username}" not found. Check the spelling.`
      );
    }
    if (!response.ok) {
      throw new Error(`Chess.com returned an error (HTTP ${response.status})`);
    }
    const data: ArchivesResponse = await response.json();
    return data.archives;
  }

  /**
   * Get games from a specific monthly archive
   */
  async getMonthlyGames(archiveUrl: string): Promise<ChessComGame[]> {
    const data = await this.fetchJson<GamesResponse>(archiveUrl);
    return data.games;
  }
}

export const chessComApi = new ChessComApiService();
