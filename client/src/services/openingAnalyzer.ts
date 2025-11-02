import { Chess } from 'chess.js';
import { ChessComGame, OpeningStats } from '@/types/chess';
import ecoA from '@assets/ecoA.json';
import ecoB from '@assets/ecoB.json';
import ecoC from '@assets/ecoC.json';
import ecoD from '@assets/ecoD.json';
import ecoE from '@assets/ecoE.json';

interface EcoOpening {
  src: string;
  eco: string;
  moves: string;
  name: string;
  scid?: string;
  eco_wiki?: string;
  chessGraph?: string;
  icsbot?: string;
  aliases?: Record<string, string>;
}

export class OpeningAnalyzer {
  private ecoData: Record<string, EcoOpening> = {};
  private loaded = false;

  async loadEcoData(): Promise<void> {
    if (this.loaded) {
      return;
    }
    else {
      try {
        this.ecoData = {
          ...ecoA,
          ...ecoB,
          ...ecoC,
          ...ecoD,
          ...ecoE,
        };
        this.loaded = true;
      } catch (error) {
        console.error('Error loading ECO data:', error);
        throw error;
      }
    }
  }

  /**
   * Find opening from FEN position
   */
  findOpening(fen: string): EcoOpening | null {
    if (!this.loaded) {
      console.warn('ECO data not loaded');
      return null;
    }

    return this.ecoData[fen] || null;
  }

  /**
   * Detect opening from game moves
   */
  detectOpening(pgn: string): EcoOpening | null {
    const chess = new Chess();
    
    try {
      chess.loadPgn(pgn);
      const history = chess.history();
      
      // Try to find opening by going through moves
      chess.reset();
      let lastFoundOpening: EcoOpening | null = null;
      
      for (let i = 0; i < Math.min(history.length, 20); i++) {
        chess.move(history[i]);
        const fen = chess.fen();
        const opening = this.findOpening(fen);
        
        if (opening) {
          lastFoundOpening = opening;
        }
      }
      
      return lastFoundOpening;
    } catch (error) {
      console.error('Error detecting opening:', error);
      return null;
    }
  }

  /**
   * Analyze openings from a list of games
   */
  analyzeOpenings(games: ChessComGame[], playerUsername: string): OpeningStats[] {
    const openingMap: Record<string, {
      games: number;
      wins: number;
      losses: number;
      draws: number;
      totalAccuracy: number;
      gamesWithAccuracy: number;
      eco: string;
      name: string;
    }> = {};

    games.forEach(game => {
      const opening = this.detectOpening(game.pgn);
      
      if (!opening) return;

      const key = opening.eco;
      const isWhite = game.white.username.toLowerCase() === playerUsername.toLowerCase();
      const playerResult = isWhite ? game.white.result : game.black.result;
      const accuracy = isWhite ? game.accuracies?.white : game.accuracies?.black;

      if (!openingMap[key]) {
        openingMap[key] = {
          games: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          totalAccuracy: 0,
          gamesWithAccuracy: 0,
          eco: opening.eco,
          name: opening.name,
        };
      }

      openingMap[key].games++;

      if (playerResult === 'win') {
        openingMap[key].wins++;
      } else if (playerResult === 'checkmated' || playerResult === 'resigned' || 
                 playerResult === 'timeout' || playerResult === 'abandoned') {
        openingMap[key].losses++;
      } else {
        openingMap[key].draws++;
      }

      if (accuracy !== undefined) {
        openingMap[key].totalAccuracy += accuracy;
        openingMap[key].gamesWithAccuracy++;
      }
    });

    return Object.values(openingMap)
      .map(data => ({
        eco: data.eco,
        name: data.name,
        games: data.games,
        wins: data.wins,
        losses: data.losses,
        draws: data.draws,
        winRate: (data.wins / data.games) * 100,
        drawRate: (data.draws / data.games) * 100,
        lossRate: (data.losses / data.games) * 100,
        averageAccuracy: data.gamesWithAccuracy > 0 
          ? data.totalAccuracy / data.gamesWithAccuracy 
          : undefined,
      }))
      .sort((a, b) => b.games - a.games);
  }
}

export const openingAnalyzer = new OpeningAnalyzer();
