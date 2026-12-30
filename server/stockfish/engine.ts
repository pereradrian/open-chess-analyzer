import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";
import { MAX_EVAL } from "./accuracy.ts";

const REPLY_TIMEOUT_MS = 30_000;

/** One Stockfish process, driven through the UCI protocol */
export class Engine {
  name = "Stockfish";
  closed = false;
  private process: ChildProcessWithoutNullStreams;
  private onLine: ((line: string) => void) | null = null;
  private onClose: ((error: Error) => void) | null = null;

  private constructor(path: string) {
    this.process = spawn(path, [], { windowsHide: true });
    createInterface({ input: this.process.stdout }).on("line", line =>
      this.onLine?.(line)
    );
    this.process.stderr.resume();
    this.process.stdin.on("error", () => {});
    this.process.on("error", error => this.handleClose(error));
    this.process.on("exit", code =>
      this.handleClose(new Error(`Stockfish stopped (exit code ${code})`))
    );
  }

  static async start(path: string): Promise<Engine> {
    const engine = new Engine(path);
    try {
      await engine.run(["uci"], "uciok", line => {
        if (line.startsWith("id name ")) engine.name = line.slice(8).trim();
      });
      await engine.run(
        [
          "setoption name Threads value 1",
          "setoption name Hash value 32",
          "isready",
        ],
        "readyok"
      );
      return engine;
    } catch (error) {
      engine.close();
      throw error;
    }
  }

  /** Evaluate the position after each move, in centipawns for White */
  async evaluateGame(
    moves: string[],
    nodes: number,
    signal: AbortSignal
  ): Promise<number[]> {
    await this.run(["ucinewgame", "isready"], "readyok");
    const evals: number[] = [];
    for (let ply = 1; ply <= moves.length; ply++) {
      signal.throwIfAborted();
      const position = moves.slice(0, ply).join(" ");
      let score = 0;
      await this.run(
        [`position startpos moves ${position}`, `go nodes ${nodes}`],
        "bestmove",
        line => {
          const match = line.match(/ score (cp|mate) (-?\d+)/);
          if (!match) return;
          const value = Number(match[2]);
          // "mate 0" means the side to move has been checkmated
          if (match[1] === "mate") score = value > 0 ? MAX_EVAL : -MAX_EVAL;
          else score = value;
        }
      );
      // Scores are for the side to move: Black after White's (odd) plies
      evals.push(ply % 2 === 1 ? -score : score);
    }
    return evals;
  }

  close(): void {
    this.closed = true;
    this.process.kill();
  }

  /** Send commands and wait for the line that ends the reply */
  private run(
    commands: string[],
    until: string,
    onLine?: (line: string) => void
  ): Promise<void> {
    if (this.closed) return Promise.reject(new Error("Stockfish is closed"));
    return new Promise((resolve, reject) => {
      const finish = (error?: Error) => {
        clearTimeout(timer);
        this.onLine = this.onClose = null;
        if (error) reject(error);
        else resolve();
      };
      const timer = setTimeout(() => {
        finish(new Error("Stockfish did not answer in time"));
        this.close();
      }, REPLY_TIMEOUT_MS);
      this.onClose = finish;
      this.onLine = line => {
        onLine?.(line);
        if (line.startsWith(until)) finish();
      };
      this.process.stdin.write(commands.join("\n") + "\n");
    });
  }

  private handleClose(error: Error): void {
    this.closed = true;
    this.onClose?.(error);
  }
}
