/** Types shared by the Stockfish API (server) and its client */

export interface StockfishStatus {
  state: "missing" | "installing" | "ready";
  /** Engine name, e.g. "Stockfish 19" (only when ready) */
  engine?: string;
  /** How many games can be analyzed at the same time */
  concurrency: number;
  /** False when there is no official build for this computer */
  canInstall: boolean;
  downloadSize?: number;
  downloadedBytes?: number;
  /** Why the last installation failed */
  error?: string;
}

export interface AnalyzeRequest {
  /** Moves from the initial position in UCI notation, e.g. "e2e4" */
  moves: string[];
}

export interface GameAccuracy {
  /** Accuracy from 0 to 100; null if that side did not move */
  white: number | null;
  black: number | null;
  /** Accuracy of each half-move, starting with White's first */
  moves: number[];
}
