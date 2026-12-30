import { ChessComGame } from "@/types/chess";

/** A player whose games are kept in this browser */
export interface SavedPlayer {
  /** Username in lower case */
  id: string;
  name: string;
  games: number;
  /** Approximate space used */
  bytes: number;
  /** When all the games were last up to date; null if never */
  updatedAt: number | null;
}

/** The games of one player in one month, as Chess.com returns them */
export interface SavedMonth {
  playerId: string;
  url: string;
  games: ChessComGame[];
  bytes: number;
  downloadedAt: number;
}

const DB_NAME = "open-chess-stats";
const DB_VERSION = 1;

let connection: Promise<IDBDatabase> | null = null;

function connect(): Promise<IDBDatabase> {
  connection ??= new Promise<IDBDatabase>((resolve, reject) => {
    // Throws where storage is not available, which also rejects the promise
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("players", { keyPath: "id" });
      request.result.createObjectStore("months", {
        keyPath: ["playerId", "url"],
      });
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onclose = () => (connection = null);
      // Do not block another tab that has a newer version of the app
      db.onversionchange = () => {
        db.close();
        connection = null;
      };
      resolve(db);
    };
  }).catch(error => {
    connection = null; // Allow trying again
    throw error;
  });
  return connection;
}

/** Run one transaction, and wait until it is really saved */
async function run<T>(
  mode: IDBTransactionMode,
  action: (
    players: IDBObjectStore,
    months: IDBObjectStore
  ) => IDBRequest<T> | void
): Promise<T> {
  const db = await connect();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(["players", "months"], mode);
    const request = action(
      transaction.objectStore("players"),
      transaction.objectStore("months")
    );
    transaction.oncomplete = () => resolve(request?.result as T);
    // Also called when there is no space left
    transaction.onabort = () => reject(transaction.error);
  });
}

function monthsOf(playerId: string): IDBKeyRange {
  // Arrays sort after any text, so this covers every URL
  return IDBKeyRange.bound([playerId], [playerId, []]);
}

/** Every function rejects if the browser does not let the app store data */
export const gameStore = {
  listPlayers: () =>
    run<SavedPlayer[]>("readonly", players => players.getAll()),

  getPlayer: (id: string) =>
    run<SavedPlayer | undefined>("readonly", players => players.get(id)),

  getMonths: (playerId: string) =>
    run<SavedMonth[]>("readonly", (_, months) =>
      months.getAll(monthsOf(playerId))
    ),

  /** Save a player, with a month that has just been downloaded if there is one */
  save: (player: SavedPlayer, month?: SavedMonth) =>
    run<void>("readwrite", (players, months) => {
      players.put(player);
      if (month) months.put(month);
    }),

  deletePlayer: (id: string) =>
    run<void>("readwrite", (players, months) => {
      players.delete(id);
      months.delete(monthsOf(id));
    }),

  deleteAll: () =>
    run<void>("readwrite", (players, months) => {
      players.clear();
      months.clear();
    }),
};
