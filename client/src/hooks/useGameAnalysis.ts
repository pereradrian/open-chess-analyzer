import { useState, useCallback } from 'react';
import { ChessComGame, GameAnalysis } from '@/types/chess';
import { chessComApi } from '@/services/chessComApi';
import { stockfishAnalyzer } from '@/services/stockfishAnalyzer';
import { PgnParser } from '@/services/pgnParser';

export interface AnalysisProgress {
  stage: 'idle' | 'fetching' | 'analyzing' | 'complete' | 'error';
  currentStep: number;
  totalSteps: number;
  message: string;
}

export function useGameAnalysis() {
  const [games, setGames] = useState<ChessComGame[]>([]);
  const [analyses, setAnalyses] = useState<GameAnalysis[]>([]);
  const [progress, setProgress] = useState<AnalysisProgress>({
    stage: 'idle',
    currentStep: 0,
    totalSteps: 0,
    message: '',
  });
  const [error, setError] = useState<string | null>(null);

  const loadFromZip = useCallback(async (file: File, analyzeWithStockfish: boolean = false) => {
    try {
      setError(null);
      setProgress({
        stage: 'fetching',
        currentStep: 0,
        totalSteps: 0,
        message: 'Procesando archivo ZIP...',
      });

      // Parse PGN files from ZIP
      const fetchedGames = await PgnParser.processZipFile(
        file,
        (current, total) => {
          setProgress({
            stage: 'fetching',
            currentStep: current,
            totalSteps: total,
            message: `Procesando archivos PGN: ${current}/${total}`,
          });
        }
      );

      setGames(fetchedGames);

      if (analyzeWithStockfish && fetchedGames.length > 0) {
        setProgress({
          stage: 'analyzing',
          currentStep: 0,
          totalSteps: fetchedGames.length,
          message: 'Inicializando motor Stockfish...',
        });

        await stockfishAnalyzer.initialize();

        const gameAnalyses = await stockfishAnalyzer.analyzeGames(
          fetchedGames,
          (current, total) => {
            setProgress({
              stage: 'analyzing',
              currentStep: current,
              totalSteps: total,
              message: `Analizando partidas: ${current}/${total}`,
            });
          }
        );

        setAnalyses(gameAnalyses);
      }

      setProgress({
        stage: 'complete',
        currentStep: fetchedGames.length,
        totalSteps: fetchedGames.length,
        message: `${fetchedGames.length} partidas cargadas${analyzeWithStockfish ? ' y analizadas' : ''}`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido';
      setError(errorMessage);
      setProgress({
        stage: 'error',
        currentStep: 0,
        totalSteps: 0,
        message: `Error: ${errorMessage}`,
      });
    }
  }, []);

  const loadAndAnalyzeGames = useCallback(async (username: string, analyzeWithStockfish: boolean = false) => {
    try {
      setError(null);
      setProgress({
        stage: 'fetching',
        currentStep: 0,
        totalSteps: 0,
        message: 'Obteniendo lista de archivos...',
      });

      // Fetch games from Chess.com
      const fetchedGames = await chessComApi.getAllGames(
        username,
        (current, total) => {
          setProgress({
            stage: 'fetching',
            currentStep: current,
            totalSteps: total,
            message: `Descargando partidas: ${current}/${total} archivos`,
          });
        }
      );

      setGames(fetchedGames);

      if (analyzeWithStockfish && fetchedGames.length > 0) {
        setProgress({
          stage: 'analyzing',
          currentStep: 0,
          totalSteps: fetchedGames.length,
          message: 'Inicializando motor Stockfish...',
        });

        await stockfishAnalyzer.initialize();

        // Analyze games with Stockfish
        const gameAnalyses = await stockfishAnalyzer.analyzeGames(
          fetchedGames,
          (current, total) => {
            setProgress({
              stage: 'analyzing',
              currentStep: current,
              totalSteps: total,
              message: `Analizando partidas: ${current}/${total}`,
            });
          }
        );

        setAnalyses(gameAnalyses);
      }

      setProgress({
        stage: 'complete',
        currentStep: fetchedGames.length,
        totalSteps: fetchedGames.length,
        message: `${fetchedGames.length} partidas cargadas${analyzeWithStockfish ? ' y analizadas' : ''}`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error desconocido';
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

  const getAnalysesByTimeClass = useCallback((timeClass: string) => {
    if (timeClass === 'all') {
      return analyses;
    }
    return analyses.filter(analysis => analysis.game.time_class === timeClass);
  }, [analyses]);

  const reset = useCallback(() => {
    setGames([]);
    setAnalyses([]);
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
    analyses,
    progress,
    error,
    loadAndAnalyzeGames,
    loadFromZip,
    getGamesByTimeClass,
    getAnalysesByTimeClass,
    reset,
  };
}
