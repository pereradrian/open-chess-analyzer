import { ChessComGame } from "@/types/chess";

/** Save the games as one PGN file, oldest first */
export function downloadPgns(games: ChessComGame[]): void {
  const text = [...games]
    .sort((a, b) => a.end_time - b.end_time)
    .map(game => game.pgn.trim())
    .join("\n\n\n");
  const url = URL.createObjectURL(
    new Blob([text + "\n"], { type: "application/x-chess-pgn" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${games[0].hero}.pgn`;
  link.click();
  // Give the browser time to start the download
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
