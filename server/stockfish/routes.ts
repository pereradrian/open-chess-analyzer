import express, { type RequestHandler } from "express";
import type { AnalyzeRequest } from "../../shared/stockfish.ts";
import { StockfishService } from "./service.ts";

const MAX_PLIES = 1000;
const UCI_MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const LOCAL_ADDRESSES = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/**
 * These routes run programs on this computer, so only pages opened from this
 * computer may use them. Checking Host stops other websites from reaching the
 * server through DNS tricks; requiring JSON (below) stops them from posting.
 */
const onlyLocal: RequestHandler = (req, res, next) => {
  const isLocal =
    LOCAL_ADDRESSES.includes(req.socket.remoteAddress ?? "") &&
    LOCAL_HOST.test(req.headers.host ?? "");
  if (isLocal) next();
  else res.status(403).json({ error: "Only available on this computer" });
};

const onlyJson: RequestHandler = (req, res, next) => {
  if (req.method !== "POST" || req.is("application/json")) next();
  else res.status(415).json({ error: "Expected JSON" });
};

function isAnalyzeRequest(body: unknown): body is AnalyzeRequest {
  const moves = (body as AnalyzeRequest | undefined)?.moves;
  return (
    Array.isArray(moves) &&
    moves.length > 0 &&
    moves.length <= MAX_PLIES &&
    moves.every(move => typeof move === "string" && UCI_MOVE.test(move))
  );
}

export function createStockfishRouter() {
  const service = new StockfishService();
  const router = express.Router();
  router.use(onlyLocal, onlyJson, express.json({ limit: "32kb" }));

  router.get("/status", async (_req, res) => {
    res.json(await service.getStatus());
  });

  router.post("/install", async (_req, res) => {
    service.install();
    res.status(202).json(await service.getStatus());
  });

  router.post("/analyze", async (req, res) => {
    if (!isAnalyzeRequest(req.body)) {
      res.status(400).json({ error: "Invalid moves" });
      return;
    }
    // Stop working if the page cancels the request
    const abort = new AbortController();
    res.on("close", () => abort.abort());
    try {
      res.json(await service.analyze(req.body.moves, abort.signal));
    } catch (error) {
      if (abort.signal.aborted) return;
      const message = error instanceof Error ? error.message : String(error);
      res.status(500).json({ error: message });
    }
  });

  return router;
}
