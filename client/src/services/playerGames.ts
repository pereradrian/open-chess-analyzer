import { ChessComGame } from "@/types/chess";
import { chessComApi, normalizeGame } from "@/services/chessComApi";
import { gameStore, SavedMonth, SavedPlayer } from "@/services/gameStore";

export interface Player extends SavedPlayer {
  /** False if the browser did not let the app store the games */
  saved: boolean;
}

export interface PlayerGames {
  player: Player;
  games: ChessComGame[];
}

interface LoadedMonth {
  saved: SavedMonth;
  games: ChessComGame[];
}

interface LoadedPlayer {
  player: Player;
  months: Map<string, LoadedMonth>;
}

interface UpdateOptions {
  isCancelled?: () => boolean;
  onProgress?: (_current: number, _total: number) => void;
}

const DAY_MS = 24 * 60 * 60 * 1000;
// Pause between downloads, to be gentle with Chess.com
const DOWNLOAD_DELAY_MS = 500;

/**
 * Whether a month was downloaded once it was over, so it has all its games.
 * The extra day covers time zones and Chess.com's own cache.
 */
export function isMonthComplete(url: string, downloadedAt: number): boolean {
  const match = url.match(/\/(\d{4})\/(\d{2})$/);
  if (!match) return false;
  // Months count from 0 here, so this is the start of the following one
  return (
    downloadedAt >= Date.UTC(Number(match[1]), Number(match[2]), 1) + DAY_MS
  );
}

/** The username as the player writes it */
function findName(id: string, games: ChessComGame[]): string | undefined {
  const last = games.at(-1);
  return [last?.white.username, last?.black.username].find(
    name => name?.toLowerCase() === id
  );
}

function loadMonth(saved: SavedMonth): LoadedMonth {
  const name = findName(saved.playerId, saved.games) ?? saved.playerId;
  return { saved, games: saved.games.map(game => normalizeGame(game, name)) };
}

/**
 * Games by player: downloads only what is missing, and keeps it in the browser.
 * Without storage it still works, but only until the page is closed.
 */
export class PlayerGamesService {
  // Reusing the same objects also keeps what was calculated from them (openings)
  private loaded = new Map<string, LoadedPlayer>();

  /** Players that can be opened without downloading everything */
  async listPlayers(): Promise<Player[]> {
    const players = new Map<string, Player>();
    try {
      for (const player of await gameStore.listPlayers()) {
        players.set(player.id, { ...player, saved: true });
      }
    } catch (error) {
      console.warn("Could not read the saved players:", error);
    }
    for (const { player } of Array.from(this.loaded.values())) {
      if (!player.saved) players.set(player.id, player);
    }
    return Array.from(players.values()).sort((a, b) =>
      a.id.localeCompare(b.id)
    );
  }

  /** Get the games of a player that was completely downloaded before */
  async open(username: string): Promise<PlayerGames | null> {
    const loaded = await this.load(username.toLowerCase());
    return loaded && loaded.player.updatedAt !== null
      ? this.toResult(loaded)
      : null;
  }

  /**
   * Download the games that are missing. Months are saved one by one, so
   * a download that was interrupted continues where it was.
   * Returns null if cancelled.
   */
  async update(
    username: string,
    { isCancelled = () => false, onProgress }: UpdateOptions = {}
  ): Promise<PlayerGames | null> {
    const id = username.toLowerCase();
    const archives = await chessComApi.getArchives(username);
    if (isCancelled()) return null;

    const loaded: LoadedPlayer = (await this.load(id)) ?? {
      player: {
        id,
        name: username,
        games: 0,
        bytes: 0,
        updatedAt: null,
        saved: true,
      },
      months: new Map(),
    };
    if (isCancelled()) return null;

    const pending = archives.filter(url => {
      const month = loaded.months.get(url);
      return !month || !isMonthComplete(url, month.saved.downloadedAt);
    });

    for (let i = 0; i < pending.length; i++) {
      if (i > 0)
        await new Promise(resolve => setTimeout(resolve, DOWNLOAD_DELAY_MS));
      if (isCancelled()) return null;
      const downloadedAt = Date.now();
      const games = await chessComApi.getMonthlyGames(pending[i]);
      if (isCancelled()) return null;

      await this.addMonth(loaded, pending[i], games, downloadedAt);
      if (isCancelled()) return null;
      onProgress?.(i + 1, pending.length);
    }

    if (loaded.player.games === 0) {
      await this.deletePlayer(id);
      throw new Error(`Chess.com user "${username}" has no games to analyze.`);
    }
    loaded.player = { ...loaded.player, updatedAt: Date.now() };
    await this.save(loaded);
    return isCancelled() ? null : this.toResult(loaded);
  }

  async deletePlayer(id: string): Promise<void> {
    this.loaded.delete(id);
    await this.ignoreMissingStorage(gameStore.deletePlayer(id));
  }

  async deleteAll(): Promise<void> {
    this.loaded.clear();
    await this.ignoreMissingStorage(gameStore.deleteAll());
  }

  private async load(id: string): Promise<LoadedPlayer | null> {
    const inMemory = this.loaded.get(id);
    if (inMemory) return inMemory;
    try {
      const player = await gameStore.getPlayer(id);
      if (!player) return null;
      const months = await gameStore.getMonths(id);
      const loaded: LoadedPlayer = {
        player: { ...player, saved: true },
        months: new Map(months.map(month => [month.url, loadMonth(month)])),
      };
      this.loaded.set(id, loaded);
      return loaded;
    } catch (error) {
      console.warn("Could not read the saved games:", error);
      return null;
    }
  }

  private async addMonth(
    loaded: LoadedPlayer,
    url: string,
    allGames: ChessComGame[],
    downloadedAt: number
  ) {
    // Skip variants (Chess960, etc.), as PgnParser does, and a copy of the
    // moves in another format that the app does not use
    const games = allGames
      .filter(game => game.rules === "chess" && game.pgn)
      .map(game => ({ ...game, tcn: undefined }));
    const text = JSON.stringify(games);
    const month: SavedMonth = {
      playerId: loaded.player.id,
      url,
      games,
      bytes: text.length,
      downloadedAt,
    };

    const previous = loaded.months.get(url);
    const unchanged = previous && JSON.stringify(previous.saved.games) === text;
    loaded.months.set(
      url,
      unchanged ? { ...previous, saved: month } : loadMonth(month)
    );

    const months = Array.from(loaded.months.values());
    loaded.player = {
      ...loaded.player,
      name: findName(loaded.player.id, games) ?? loaded.player.name,
      games: months.reduce((sum, { saved }) => sum + saved.games.length, 0),
      bytes: months.reduce((sum, { saved }) => sum + saved.bytes, 0),
    };
    this.loaded.set(loaded.player.id, loaded);
    await this.save(loaded, month);
  }

  private async save(loaded: LoadedPlayer, month?: SavedMonth): Promise<void> {
    // Once a month is missing, saving the rest would leave a gap
    if (!loaded.player.saved) return;
    try {
      await gameStore.save(loaded.player, month);
    } catch (error) {
      console.warn("Could not save the games:", error);
      loaded.player = { ...loaded.player, saved: false };
    }
  }

  private async ignoreMissingStorage(action: Promise<void>): Promise<void> {
    try {
      await action;
    } catch (error) {
      console.warn("Could not delete the saved games:", error);
    }
  }

  private toResult({ player, months }: LoadedPlayer): PlayerGames {
    const games = Array.from(months.values())
      .sort((a, b) => a.saved.url.localeCompare(b.saved.url))
      .flatMap(month => month.games);
    return { player, games };
  }
}

export const playerGames = new PlayerGamesService();
