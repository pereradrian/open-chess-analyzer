import { useState, useCallback } from 'react';
import { ChessComGame } from '@/types/chess';
import { chessComApi } from '@/services/chessComApi';

export interface AnalysisProgress {
  stage: 'idle' | 'fetching' | 'complete' | 'error';
  currentStep: number;
  totalSteps: number;
  message: string;
}

export function useGameAnalysis() {
  const [games, setGames] = useState<ChessComGame[]>([]);
  const [progress, setProgress] = useState<AnalysisProgress>({
    stage: 'idle',
    currentStep: 0,
    totalSteps: 0,
    message: '',
  });
  const [error, setError] = useState<string | null>(null);

  const loadFromZip = useCallback(async (file: File) => {
    try {
      setError(null);
      setProgress({
        stage: 'fetching',
        currentStep: 0,
        totalSteps: 0,
        message: 'Processing ZIP file...',
      });

      // Parse PGN files from ZIP
      const { PgnParser } = await import('@/services/pgnParser');
      const fetchedGames = await PgnParser.processZipFile(
        file,
        (current, total) => {
          setProgress({
            stage: 'fetching',
            currentStep: current,
            totalSteps: total,
            message: `Processing PGN files: ${current}/${total}`,
          });
        }
      );

      setGames(fetchedGames);

      setProgress({
        stage: 'complete',
        currentStep: fetchedGames.length,
        totalSteps: fetchedGames.length,
        message: `${fetchedGames.length} games loaded`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      setProgress({
        stage: 'error',
        currentStep: 0,
        totalSteps: 0,
        message: `Error: ${errorMessage}`,
      });
    }
  }, []);

  const loadAndAnalyzeGames = useCallback(async (username: string) => {
    try {
      setError(null);
      setProgress({
        stage: 'fetching',
        currentStep: 0,
        totalSteps: 0,
        message: 'Fetching archive list...',
      });

      // Fetch games from Chess.com
      const fetchedGames = await chessComApi.getAllGames(
        username,
        (current, total) => {
          setProgress({
            stage: 'fetching',
            currentStep: current,
            totalSteps: total,
            message: `Downloading games: ${current}/${total} archives`,
          });
        }
      );

      setGames(fetchedGames);

      setProgress({
        stage: 'complete',
        currentStep: fetchedGames.length,
        totalSteps: fetchedGames.length,
        message: `${fetchedGames.length} games loaded`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      setProgress({
        stage: 'error',
        currentStep: 0,
        totalSteps: 0,
        message: `Error: ${errorMessage}`,
      });
    }
  }, []);

  const getGamesByTimeClass = useCallback((timeClass: string) => {
    if (timeClass === 'all') {
      return games;
    }
    return games.filter(game => game.time_class === timeClass);
  }, [games]);

  const reset = useCallback(() => {
    setGames([]);
    setProgress({
      stage: 'idle',
      currentStep: 0,
      totalSteps: 0,
      message: '',
    });
    setError(null);
  }, []);

  return {
    games,
    progress,
    error,
    loadAndAnalyzeGames,
    loadFromZip,
    getGamesByTimeClass,
    reset,
  };
}
