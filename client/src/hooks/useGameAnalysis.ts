import { useState, useCallback, useEffect, useRef } from "react";
import { ChessComGame } from "@/types/chess";
import { Player, PlayerGames, playerGames } from "@/services/playerGames";

// Do not look for new games again if it was done a moment ago
const RECENT_MS = 10 * 60 * 1000;

export interface AnalysisProgress {
  stage: "idle" | "fetching" | "complete" | "error";
  currentStep: number;
  totalSteps: number;
  message: string;
}

export function useGameAnalysis() {
  const [games, setGames] = useState<ChessComGame[]>([]);
  const [player, setPlayer] = useState<Player | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Only the last request may change what is on screen
  const requestRef = useRef(0);
  const [progress, setProgress] = useState<AnalysisProgress>({
    stage: "idle",
    currentStep: 0,
    totalSteps: 0,
    message: "",
  });
  const [error, setError] = useState<string | null>(null);

  const loadFromZip = useCallback(async (file: File) => {
    try {
      requestRef.current++;
      setUpdating(false);
      setNotice(null);
      setError(null);
      setProgress({
        stage: "fetching",
        currentStep: 0,
        totalSteps: 0,
        message: "Processing ZIP file...",
      });

      // Parse PGN files from ZIP
      const { PgnParser } = await import("@/services/pgnParser");
      const fetchedGames = await PgnParser.processZipFile(
        file,
        (current, total) => {
          setProgress({
            stage: "fetching",
            currentStep: current,
            totalSteps: total,
            message: `Processing PGN files: ${current}/${total}`,
          });
        }
      );

      setGames(fetchedGames);
      setPlayer(null);

      setProgress({
        stage: "complete",
        currentStep: fetchedGames.length,
        totalSteps: fetchedGames.length,
        message: `${fetchedGames.length} games loaded`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(errorMessage);
      setProgress({
        stage: "error",
        currentStep: 0,
        totalSteps: 0,
        message: `Error: ${errorMessage}`,
      });
    }
  }, []);

  const refreshPlayers = useCallback(async () => {
    setPlayers(await playerGames.listPlayers());
  }, []);

  useEffect(() => {
    refreshPlayers();
  }, [refreshPlayers]);

  const show = useCallback((result: PlayerGames) => {
    setGames(result.games);
    setPlayer(result.player);
    setProgress({
      stage: "complete",
      currentStep: result.games.length,
      totalSteps: result.games.length,
      message: `${result.games.length.toLocaleString("en")} games loaded`,
    });
  }, []);

  /** Look for new games of a player that is already on screen */
  const updatePlayer = useCallback(
    async (current: PlayerGames) => {
      const request = ++requestRef.current;
      const isCancelled = () => requestRef.current !== request;
      setNotice(null);
      setUpdating(true);
      try {
        const result = await playerGames.update(current.player.name, {
          isCancelled,
        });
        if (!result) return;
        const added = result.games.length - current.games.length;
        // Keep the same list if nothing changed, to not repeat the calculations
        const changed =
          added !== 0 ||
          result.games.some((game, i) => game !== current.games[i]);
        show(changed ? result : { ...result, games: current.games });
        if (added > 0) setNotice(`${added.toLocaleString("en")} new`);
      } catch (err) {
        console.warn("Could not update the games:", err);
        if (!isCancelled()) setNotice("Could not check for new games");
      } finally {
        if (!isCancelled()) setUpdating(false);
        refreshPlayers();
      }
    },
    [refreshPlayers, show]
  );

  /** Show a player: at once if the games are saved, or after downloading them */
  const openPlayer = useCallback(
    async (username: string) => {
      // Opening another player stops what was being downloaded
      const request = ++requestRef.current;
      const isCancelled = () => requestRef.current !== request;
      setError(null);
      setNotice(null);
      setUpdating(false);
      setProgress({
        stage: "fetching",
        currentStep: 0,
        totalSteps: 0,
        message: "Looking for games...",
      });

      try {
        const saved = await playerGames.open(username);
        if (isCancelled()) return;
        if (saved) {
          show(saved);
          if (Date.now() - (saved.player.updatedAt ?? 0) > RECENT_MS)
            updatePlayer(saved);
          return;
        }

        const result = await playerGames.update(username, {
          isCancelled,
          onProgress: (current, total) => {
            setProgress({
              stage: "fetching",
              currentStep: current,
              totalSteps: total,
              message: `Downloading games: ${current}/${total} months`,
            });
          },
        });
        if (result) show(result);
      } catch (err) {
        if (isCancelled()) return;
        const errorMessage = !navigator.onLine
          ? "There is no connection. You can still open the players you have saved."
          : err instanceof Error
            ? err.message
            : "Unknown error";
        setError(errorMessage);
        setProgress({
          stage: "error",
          currentStep: 0,
          totalSteps: 0,
          message: `Error: ${errorMessage}`,
        });
      } finally {
        refreshPlayers();
      }
    },
    [refreshPlayers, show, updatePlayer]
  );

  const reset = useCallback(() => {
    requestRef.current++; // Stop any download
    setGames([]);
    setPlayer(null);
    setUpdating(false);
    setNotice(null);
    setError(null);
    setProgress({ stage: "idle", currentStep: 0, totalSteps: 0, message: "" });
  }, []);

  /** Delete the saved games of one player, or of all of them */
  const deleteGames = useCallback(
    async (id?: string) => {
      // Also stops a download, which would save the games again
      if (!id || id === player?.id || progress.stage === "fetching") reset();
      await (id ? playerGames.deletePlayer(id) : playerGames.deleteAll());
      await refreshPlayers();
    },
    [player, progress.stage, refreshPlayers, reset]
  );

  const getGamesByTimeClass = useCallback(
    (timeClass: string) => {
      if (timeClass === "all") {
        return games;
      }
      return games.filter(game => game.time_class === timeClass);
    },
    [games]
  );

  return {
    games,
    player,
    players,
    progress,
    updating,
    notice,
    error,
    openPlayer,
    updatePlayer: () => player && updatePlayer({ player, games }),
    deleteGames,
    loadFromZip,
    getGamesByTimeClass,
  };
}
