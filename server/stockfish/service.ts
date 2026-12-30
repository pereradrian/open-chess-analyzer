import { createHash } from "node:crypto";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { GameAccuracy, StockfishStatus } from "../../shared/stockfish.ts";
import { gameAccuracy } from "./accuracy.ts";
import { Engine } from "./engine.ts";
import { build, DATA_DIR, findCandidates, installEngine } from "./install.ts";

/** Search effort per position: higher is more precise but slower */
const NODES = Number(process.env.STOCKFISH_NODES) || 20_000;
/** Leave half of the computer free */
const CONCURRENCY = Math.max(1, Math.floor(os.availableParallelism() / 2));
const IDLE_MS = 60_000;
const CACHE_FILE = path.join(DATA_DIR, "analysis.jsonl");

export class StockfishService {
  private engine: { path: string; name: string } | null = null;
  private installing = false;
  private downloadedBytes = 0;
  private error: string | undefined;
  private idleEngines: Engine[] = [];
  private running = 0;
  private waiting: (() => void)[] = [];
  private idleTimer: NodeJS.Timeout | undefined;
  private cache: Promise<Map<string, GameAccuracy>> | undefined;

  async getStatus(): Promise<StockfishStatus> {
    if (!this.installing && !this.engine) await this.detect();
    return {
      state: this.installing ? "installing" : this.engine ? "ready" : "missing",
      engine: this.engine?.name,
      concurrency: CONCURRENCY,
      canInstall: Boolean(build),
      downloadSize: build?.size,
      downloadedBytes: this.installing ? this.downloadedBytes : undefined,
      error: this.error,
    };
  }

  /** Start installing in the background; follow it with getStatus() */
  install(): void {
    if (this.installing || this.engine) return;
    this.installing = true;
    this.downloadedBytes = 0;
    this.error = undefined;
    installEngine(bytes => (this.downloadedBytes = bytes))
      .then(() => this.detect())
      .then(() => {
        if (!this.engine) throw new Error("Stockfish does not run here");
      })
      .catch(error => {
        console.error("Could not install Stockfish:", error);
        this.error = error instanceof Error ? error.message : String(error);
      })
      .finally(() => (this.installing = false));
  }

  async analyze(moves: string[], signal: AbortSignal): Promise<GameAccuracy> {
    if (!this.engine) await this.detect();
    if (!this.engine) throw new Error("Stockfish is not installed");

    const key = createHash("sha256")
      .update([this.engine.name, NODES, ...moves].join(" "))
      .digest("hex");
    const cache = await this.loadCache();
    const cached = cache.get(key);
    if (cached) return cached;

    const evals = await this.withEngine(signal, engine =>
      engine.evaluateGame(moves, NODES, signal)
    );
    const result = gameAccuracy(evals);
    cache.set(key, result);
    await mkdir(DATA_DIR, { recursive: true });
    await appendFile(CACHE_FILE, JSON.stringify({ key, result }) + "\n");
    return result;
  }

  private async detect(): Promise<void> {
    for (const candidate of await findCandidates()) {
      try {
        const engine = await Engine.start(candidate);
        this.engine = { path: candidate, name: engine.name };
        engine.close();
        return;
      } catch {
        // Not there or not runnable: try the next one
      }
    }
  }

  private async withEngine<T>(
    signal: AbortSignal,
    task: (engine: Engine) => Promise<T>
  ): Promise<T> {
    if (this.running >= CONCURRENCY) {
      // The slot is handed over by whoever finishes, so running stays the same
      await new Promise<void>(resolve => this.waiting.push(resolve));
    } else {
      this.running++;
    }
    clearTimeout(this.idleTimer);
    let engine: Engine | undefined;
    try {
      signal.throwIfAborted();
      engine =
        this.idleEngines.pop() ?? (await Engine.start(this.engine!.path));
      return await task(engine);
    } finally {
      if (engine && !engine.closed) this.idleEngines.push(engine);
      const next = this.waiting.shift();
      if (next) next();
      else if (--this.running === 0) {
        this.idleTimer = setTimeout(() => {
          this.idleEngines.splice(0).forEach(idle => idle.close());
        }, IDLE_MS).unref();
      }
    }
  }

  private loadCache(): Promise<Map<string, GameAccuracy>> {
    this.cache ??= readFile(CACHE_FILE, "utf8")
      .catch(() => "")
      .then(text => {
        const cache = new Map<string, GameAccuracy>();
        for (const line of text.split("\n")) {
          try {
            const { key, result } = JSON.parse(line);
            cache.set(key, result);
          } catch {
            // Skip blank lines and lines cut short by a crash
          }
        }
        return cache;
      });
    return this.cache;
  }
}
