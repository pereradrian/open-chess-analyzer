import { Chess } from 'chess.js';
import { ChessComGame, GameAnalysis, MoveAnalysis } from '@/types/chess';

export class StockfishAnalyzer {
  private worker: Worker | null = null;
  private engineReady = false;
  private messageQueue: Array<(value: any) => void> = [];

  async initialize(): Promise<void> {
    if (this.worker) {
      return;
    }

    // TODO: Stockfish integration requires proper setup
    // For now, we'll skip the actual engine initialization
    console.warn('Stockfish analysis is not yet fully implemented');
    return Promise.resolve();

    /* Commented out until stockfish package is properly configured
    return new Promise((resolve, reject) => {
      try {
        // Import stockfish as a module
        // @ts-ignore - Dynamic import of stockfish
        import('stockfish').then((stockfishModule: any) => {
          this.worker = stockfishModule.default ? stockfishModule.default() : stockfishModule();
          
          this.worker!.onmessage = (event) => {
            const message = event.data;
            
            if (message === 'readyok') {
              this.engineReady = true;
              resolve();
            }
            
            // Handle queued messages
            if (this.messageQueue.length > 0) {
              const callback = this.messageQueue.shift();
              if (callback) {
                callback(message);
              }
            }
          };

          this.worker!.onerror = (error) => {
            console.error('Stockfish worker error:', error);
            reject(error);
          };

          // Initialize UCI
          this.sendCommand('uci');
          this.sendCommand('isready');
        }).catch(reject);
      } catch (error) {
        reject(error);
      }
    });
    */
  }

  private sendCommand(command: string): void {
    if (this.worker) {
      this.worker.postMessage(command);
    }
  }

  private async waitForBestMove(): Promise<string> {
    return new Promise((resolve) => {
      const callback = (message: string) => {
        if (typeof message === 'string' && message.startsWith('bestmove')) {
          resolve(message);
        } else {
          this.messageQueue.push(callback);
        }
      };
      this.messageQueue.push(callback);
    });
  }

  private async getEvaluation(fen: string, depth: number = 15): Promise<number> {
    if (!this.engineReady) {
      await this.initialize();
    }

    this.sendCommand(`position fen ${fen}`);
    this.sendCommand(`go depth ${depth}`);

    return new Promise((resolve) => {
      const callback = (message: string) => {
        if (typeof message === 'string') {
          // Look for evaluation in centipawns
          const cpMatch = message.match(/score cp (-?\d+)/);
          if (cpMatch) {
            resolve(parseInt(cpMatch[1]));
            return;
          }
          
          // Look for mate score
          const mateMatch = message.match(/score mate (-?\d+)/);
          if (mateMatch) {
            const mateIn = parseInt(mateMatch[1]);
            // Convert mate to centipawns (very high value)
            resolve(mateIn > 0 ? 10000 : -10000);
            return;
          }
          
          // If bestmove received without score, return 0
          if (message.startsWith('bestmove')) {
            resolve(0);
            return;
          }
        }
        
        this.messageQueue.push(callback);
      };
      
      this.messageQueue.push(callback);
    });
  }

  private classifyMove(centipawnLoss: number): MoveAnalysis['classification'] {
    if (centipawnLoss < 0) return 'brilliant';
    if (centipawnLoss === 0) return 'best';
    if (centipawnLoss <= 10) return 'excellent';
    if (centipawnLoss <= 25) return 'good';
    if (centipawnLoss <= 50) return 'inaccuracy';
    if (centipawnLoss <= 100) return 'mistake';
    return 'blunder';
  }

  async analyzeGame(
    game: ChessComGame,
    onProgress?: (moveNumber: number, totalMoves: number) => void
  ): Promise<GameAnalysis> {
    const chess = new Chess();
    chess.loadPgn(game.pgn);
    
    const history = chess.history({ verbose: true });
    const moves: MoveAnalysis[] = [];
    
    let totalCentipawnLoss = 0;
    let blunders = 0;
    let mistakes = 0;
    let inaccuracies = 0;

    // Reset to start position
    chess.reset();
    let previousEval = 0;

    for (let i = 0; i < history.length; i++) {
      const move = history[i];
      
      // Get evaluation before move
      const evalBefore = i === 0 ? 0 : previousEval;
      
      // Make the move
      chess.move(move.san);
      
      // Get evaluation after move
      const evalAfter = await this.getEvaluation(chess.fen(), 12);
      
      // Flip evaluation if black to move (from black's perspective)
      const adjustedEvalBefore = move.color === 'b' ? -evalBefore : evalBefore;
      const adjustedEvalAfter = move.color === 'b' ? -evalAfter : evalAfter;
      
      // Calculate centipawn loss
      const centipawnLoss = Math.max(0, adjustedEvalBefore - adjustedEvalAfter);
      
      const classification = this.classifyMove(centipawnLoss);
      
      if (classification === 'blunder') blunders++;
      else if (classification === 'mistake') mistakes++;
      else if (classification === 'inaccuracy') inaccuracies++;
      
      totalCentipawnLoss += centipawnLoss;
      
      moves.push({
        move: move.san,
        evaluation: evalAfter,
        evaluationBefore: evalBefore,
        evaluationAfter: evalAfter,
        centipawnLoss,
        moveNumber: Math.floor(i / 2) + 1,
        color: move.color === 'w' ? 'white' : 'black',
        classification,
      });
      
      previousEval = evalAfter;
      
      if (onProgress) {
        onProgress(i + 1, history.length);
      }
    }

    const averageAccuracy = history.length > 0 
      ? Math.max(0, 100 - (totalCentipawnLoss / history.length))
      : 0;

    return {
      game,
      moves,
      averageAccuracy,
      blunders,
      mistakes,
      inaccuracies,
    };
  }

  async analyzeGames(
    games: ChessComGame[],
    onProgress?: (gameNumber: number, totalGames: number) => void
  ): Promise<GameAnalysis[]> {
    const analyses: GameAnalysis[] = [];

    for (let i = 0; i < games.length; i++) {
      const analysis = await this.analyzeGame(games[i]);
      analyses.push(analysis);
      
      if (onProgress) {
        onProgress(i + 1, games.length);
      }
    }

    return analyses;
  }

  destroy(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.engineReady = false;
      this.messageQueue = [];
    }
  }
}

export const stockfishAnalyzer = new StockfishAnalyzer();
