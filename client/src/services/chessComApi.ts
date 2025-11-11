import { ArchivesResponse, GamesResponse, ChessComGame } from "@/types/chess";

const BASE_URL = "https://api.chess.com/pub";
const USER_AGENT = "ChessAnalyzer/1.0 (contact: chess-analyzer@example.com)";
const USE_PROXY = true;

export class ChessComApiService {
  private async fetchWithHeaders<T>(url: string): Promise<T> {
    if (USE_PROXY) {
      const proxy = "https://api.allorigins.win/get?url=";
      const response = await fetch(`${proxy}${encodeURIComponent(url)}`);
      const json = await response.json();
      return JSON.parse(json.contents);
    }
    else {
      const response = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data: T = await response.json()
      return data;
    }
  }

  /**
   * Get list of monthly archives for a player
   */
  async getArchives(username: string): Promise<string[]> {
    const url = `${BASE_URL}/player/${username}/games/archives`;
    const data = await this.fetchWithHeaders<ArchivesResponse>(url);
    return data.archives;
  }

  /**
   * Get games from a specific monthly archive
   */
  async getMonthlyGames(archiveUrl: string): Promise<ChessComGame[]> {
    const data = await this.fetchWithHeaders<GamesResponse>(archiveUrl);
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
      allGames.push(...games);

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
