import { Chess } from "chess.js";
import { ChessComGame } from "@/types/chess";
import type {
  AnalyzeRequest,
  GameAccuracy,
  StockfishStatus,
} from "@shared/stockfish";

const API = "/api/stockfish";
const INSTALL_POLL_MS = 500;

export interface StockfishState {
  /** null while checking; "unavailable" if this server does not offer it */
  status: StockfishStatus | "unavailable" | null;
  /** Accuracy by game URL */
  results: ReadonlyMap<string, GameAccuracy>;
  /** Current analysis, if there is one */
  run: { done: number; total: number; startedAt: number } | null;
  error: string | null;
}

/** Moves in UCI notation; null if the game cannot be analyzed */
function getMoves(game: ChessComGame): string[] | null {
  try {
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    // Games from a custom position are not supported
    if (chess.getHeaders().FEN) return null;
    const moves = chess.history({ verbose: true }).map(move => move.lan);
    return moves.length > 0 ? moves : null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(API + path, init);
  const isJson = response.headers.get("content-type")?.includes("json");
  const body = isJson ? await response.json() : null;
  if (!response.ok || !body) {
    throw new Error(body?.error ?? `Server error (HTTP ${response.status})`);
  }
  return body;
}

const post = <T>(path: string, body: unknown, signal?: AbortSignal) =>
  request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

/**
 * Talks to the Stockfish running on our server. Kept outside React so an
 * analysis goes on while the user switches tabs.
 */
class StockfishClient {
  private state: StockfishState = {
    status: null,
    results: new Map(),
    run: null,
    error: null,
  };
  private listeners = new Set<() => void>();
  private abort: AbortController | null = null;
  private polling = false;

  getState = () => this.state;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private update(changes: Partial<StockfishState>) {
    this.state = { ...this.state, ...changes };
    this.listeners.forEach(listener => listener());
  }

  /** Check the server, and keep checking while it installs Stockfish */
  async refresh(): Promise<void> {
    if (this.polling) return;
    this.polling = true;
    try {
      for (;;) {
        const status = await request<StockfishStatus>("/status");
        this.update({ status });
        if (status.state !== "installing") break;
        await new Promise(resolve => setTimeout(resolve, INSTALL_POLL_MS));
      }
    } catch {
      this.update({ status: "unavailable" });
    } finally {
      this.polling = false;
    }
  }

  async install(): Promise<void> {
    try {
      this.update({ status: await post<StockfishStatus>("/install", {}) });
    } catch {
      // refresh() reports what is wrong
    }
    await this.refresh();
  }

  /** Analyze the given games, several at a time, skipping those already done */
  async analyze(games: ChessComGame[]): Promise<void> {
    const { status, results, run } = this.state;
    if (run || !status || status === "unavailable") return;

    const pending = games.filter(game => !results.has(game.url));
    const total = pending.length;
    const abort = new AbortController();
    this.abort = abort;
    this.update({
      run: { done: 0, total, startedAt: Date.now() },
      error: null,
    });

    const worker = async () => {
      for (;;) {
        const game = pending.shift();
        if (!game || abort.signal.aborted) return;
        const moves = getMoves(game);
        const accuracy =
          moves &&
          (await post<GameAccuracy>(
            "/analyze",
            { moves } satisfies AnalyzeRequest,
            abort.signal
          ));
        const newResults = new Map(this.state.results);
        if (accuracy) newResults.set(game.url, accuracy);
        const current = this.state.run!;
        this.update({
          results: newResults,
          run: { ...current, done: current.done + 1 },
        });
      }
    };

    try {
      await Promise.all(Array.from({ length: status.concurrency }, worker));
    } catch (error) {
      if (!abort.signal.aborted) {
        abort.abort();
        this.update({
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    } finally {
      this.abort = null;
      this.update({ run: null });
    }
  }

  stop(): void {
    this.abort?.abort();
  }
}

export const stockfishClient = new StockfishClient();
