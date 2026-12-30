import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createStockfishRouter } from "./stockfish/routes.ts";

const PORT = Number(process.env.PORT) || 3000;
// Only reachable from this computer unless HOST says otherwise
const HOST = process.env.HOST || "localhost";
// Turn it off when other people can open the app: analysis is heavy work
const STOCKFISH_ENABLED = process.env.STOCKFISH !== "off";

// The built client is next to the built server, in dist/public
const publicDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "public"
);

const app = express();
app.disable("x-powered-by");
if (STOCKFISH_ENABLED) app.use("/api/stockfish", createStockfishRouter());
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not available on this server" });
});
app.use(express.static(publicDir));

// Client-side routing: serve index.html for every other route
app.get("/{*path}", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(PORT, HOST, error => {
  if (error) {
    const inUse = (error as NodeJS.ErrnoException).code === "EADDRINUSE";
    console.error(
      inUse
        ? `Port ${PORT} is already in use. Is the app already running? To use another port, set PORT.`
        : error
    );
    process.exit(1);
  }
  console.log(`OpenChessStats is running on http://${HOST}:${PORT}/`);
  if (!STOCKFISH_ENABLED) console.log("Stockfish analysis is off");
});
