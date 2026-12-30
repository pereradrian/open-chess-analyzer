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

function normalizeResult(result: string): 'win' | 'draw' | 'loss' {
  if (result === 'win') return 'win';
  return DRAW_RESULTS.has(result) ? 'draw' : 'loss';
}

function getPgnHeader(pgn: string, name: string): string | undefined {
  return pgn.match(new RegExp(`\\[${name}\\s+"([^"]*)"\\]`))?.[1];
}

/**
 * Convert a raw API game to the same shape PgnParser produces
 */
function normalizeGame(game: ChessComGame, username: string): ChessComGame {
  return {
    ...game,
    hero: username,
    white: { ...game.white, result: normalizeResult(game.white.result) },
    black: { ...game.black, result: normalizeResult(game.black.result) },
    termination: getPgnHeader(game.pgn, 'Termination') ?? 'unknown',
    result: getPgnHeader(game.pgn, 'Result') ?? '*',
  };
}

export class ChessComApiService {
  /**
   * chess.com allows cross-origin requests, so no proxy is needed.
   * Do not add custom headers: they would trigger a CORS preflight.
   */
  private async fetchJson<T>(url: string): Promise<T> {
    const response = await fetch(url);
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
    const response = await fetch(url);
    if (response.status === 404) {
      throw new Error(`Chess.com user "${username}" not found. Check the spelling.`);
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

  /**
   * Get all games for a player
   * This will fetch all monthly archives sequentially to avoid rate limiting
   */
  async getAllGames(
    username: string,
    onProgress?: (_current: number, _total: number) => void
  ): Promise<ChessComGame[]> {
    const archives = await this.getArchives(username);
    const allGames: ChessComGame[] = [];

    for (let i = 0; i < archives.length; i++) {
      const archiveUrl = archives[i];
      
      // Add delay to avoid rate limiting (serial access is unlimited)
      if (i > 0) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      const games = await this.getMonthlyGames(archiveUrl);
      // Skip variants (Chess960, etc.), as PgnParser does
      for (const game of games) {
        if (game.rules === 'chess' && game.pgn) {
          allGames.push(normalizeGame(game, username));
        }
      }

      if (onProgress) {
        onProgress(i + 1, archives.length);
      }
    }

    return allGames;
  }

  /**
   * Get games filtered by time class
   */
  async getGamesByTimeClass(
    username: string,
    timeClass: 'bullet' | 'blitz' | 'rapid' | 'daily',
    onProgress?: (current: number, total: number) => void
  ): Promise<ChessComGame[]> {
    const allGames = await this.getAllGames(username, onProgress);
    return allGames.filter(game => game.time_class === timeClass);
  }

  /**
   * Group games by time class
   */
  groupGamesByTimeClass(games: ChessComGame[]): Record<string, ChessComGame[]> {
    return games.reduce((acc, game) => {
      const timeClass = game.time_class || 'unknown';
      if (!acc[timeClass]) {
        acc[timeClass] = [];
      }
      acc[timeClass].push(game);
      return acc;
    }, {} as Record<string, ChessComGame[]>);
  }
}

export const chessComApi = new ChessComApiService();
