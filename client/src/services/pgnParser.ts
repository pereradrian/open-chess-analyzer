import JSZip from 'jszip';
import { Chess } from 'chess.js';
import { ChessComGame } from '@/types/chess';

/**
 * Determines if a chess game is to be skipped.
 */
function skipChessGame(pgnText: string) : boolean {
  return /\[Variant\s+"Chess960"\]/i.test(pgnText) || /\[Variant\s+"FischerRandom"\]/i.test(pgnText)
}

/**
 * Extract a unique identifier from a PGN text.
 * Example: 2025-10-30_Live_Perrini95_vs_PhantomEagle96
 */
function extractGameId(pgnText: string): string {
  const getHeader = (name: string) => {
    const regex = new RegExp(`\\[${name}\\s+"([^"]+)"\\]`, "i");
    const match = pgnText.match(regex);
    return match ? match[1] : null;
  };

  const date = (getHeader("Date") || "unknown-date").replace(/\./g, "-");
  const event = (getHeader("Event") || "UnknownEvent").replace(/\s+/g, "");
  const white = (getHeader("White") || "White").replace(/\s+/g, "");
  const black = (getHeader("Black") || "Black").replace(/\s+/g, "");

  // Intentar extraer el número de la partida de la URL
  const link = getHeader("Link");
  const match = link?.match(/\/game\/(?:live|daily)\/(\d+)/);
  const gameNumber = match ? match[1] : null;

  return gameNumber
    ? `${date}_${event}_${white}_vs_${black}_${gameNumber}`
    : `${date}_${event}_${white}_vs_${black}`;
}

export class PgnParser {
  /**
   * Parse a single PGN string into a ChessComGame object
   */
  static parsePgn(pgnText: string, fileName:string): ChessComGame | null {
    const gameId = extractGameId(pgnText)
    // Revisar si es Chess960
    if (skipChessGame(pgnText)) {
      console.warn(`Skipping game.`);
      return null;
    }

    try {
      const chess = new Chess();

      // Load PGN, capturando errores y mostrando el contenido que falla
      try {
        chess.loadPgn(pgnText);
      } catch (error) {
        console.warn('Failed to load PGN:', pgnText);
        console.error(error);
        return null;
      }

      // Extraer headers
      const headers = chess.getHeaders();
      // Extraer username del nombre del fichero
      const match = fileName.match(/^(.*)_\d{4}_\d{2}\.pgn$/);
      const hero = match ? match[1] : 'Unkwown';

      // Información de jugadores
      const whitePlayer = headers.White || 'Unknown';
      const blackPlayer = headers.Black || 'Unknown';
      const whiteElo = parseInt(headers.WhiteElo || '1500');
      const blackElo = parseInt(headers.BlackElo || '1500');

      // Resultado
      const result = headers.Result || '*';
      let whiteResult = 'unknown';
      let blackResult = 'unknown';
      if (result === '1-0') {
        whiteResult = 'win';
        blackResult = 'loss';
      } else if (result === '0-1') {
        whiteResult = 'loss';
        blackResult = 'win';
      } else if (result === '1/2-1/2') {
        whiteResult = 'draw';
        blackResult = 'draw';
      }

      // Control de tiempo
      const timeControl = headers.TimeControl || '600';
      const timeClass = this.determineTimeClass(timeControl);

      // Fecha
      const date = headers.Date || new Date().toISOString().split('T')[0];
      const endTime = new Date(date).getTime() / 1000;

      // FEN final
      const fen = chess.fen();

      const termination = headers.Termination;

      // Crear objeto ChessComGame
      const game: ChessComGame = {
        white: {
          username: whitePlayer,
          rating: whiteElo,
          result: whiteResult,
          '@id': `https://api.chess.com/pub/player/${whitePlayer.toLowerCase()}`,
        },
        black: {
          username: blackPlayer,
          rating: blackElo,
          result: blackResult,
          '@id': `https://api.chess.com/pub/player/${blackPlayer.toLowerCase()}`,
        },
        hero : hero,
        url: headers.Site || '',
        fen: fen,
        pgn: pgnText,
        end_time: endTime,
        time_control: timeControl,
        time_class: timeClass,
        rules: 'chess',
        rated: true,
        termination: termination,
        result: result,
      };

      return game;
    } catch (error) {
      console.error('Unexpected error parsing PGN:', error);
      console.warn('PGN that caused error:', pgnText);
      return null;
    }
  }

  private static determineTimeClass(timeControl: string): 'bullet' | 'blitz' | 'rapid' | 'daily' {
    const match = timeControl.match(/^(\d+)/);
    if (!match) return 'rapid';
    const baseTime = parseInt(match[1]);
    if (baseTime < 180) return 'bullet';
    if (baseTime < 600) return 'blitz';
    if (baseTime < 86400) return 'rapid';
    return 'daily';
  }

  static parseMultiplePgns(fileContent: string, fileName:string): ChessComGame[] {
    const games: ChessComGame[] = [];
    const pgnGames = fileContent.split(/\n\s*\n(?=\[Event)/);
    pgnGames.forEach((pgnText) => {
      if (pgnText.trim()) {
        const game = this.parsePgn(pgnText, fileName);
        if (game) games.push(game);
      }
    });
    return games;
  }

  static async processZipFile(file: File, onProgress?: (current: number, total: number) => void): Promise<ChessComGame[]> {
    const allGames: ChessComGame[] = [];
    const zip = await JSZip.loadAsync(file);
    const files = Object.keys(zip.files).filter(name => !zip.files[name].dir && name.toLowerCase().endsWith('.pgn'));

    for (let i = 0; i < files.length; i++) {
      const fileName = files[i];
      try {
        const content = await zip.files[fileName].async('string');
        const games = this.parseMultiplePgns(content, fileName);
        allGames.push(...games);
      } catch (error) {
        console.error(`Error processing file ${fileName}:`, error);
      }
      if (onProgress) onProgress(i + 1, files.length);
    }
    return allGames;
  }
}
