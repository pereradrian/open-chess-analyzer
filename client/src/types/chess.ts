export interface ChessComPlayer {
  username: string;
  rating: number;
  result: string;
  '@id': string;
}

export interface ChessComGame {
  hero: string
  white: ChessComPlayer;
  black: ChessComPlayer;
  accuracies?: {
    white: number;
    black: number;
  };
  url: string;
  fen: string;
  pgn: string;
  start_time?: number;
  end_time: number;
  time_control: string;
  time_class: 'daily' | 'rapid' | 'blitz' | 'bullet';
  rules: string;
  rated?: boolean;
  tcn?: string;
  uuid?: string;
  initial_setup?: string;
  tournament?: string;
  match?: string;
  termination: string;
  result: string;
}

export interface ArchivesResponse {
  archives: string[];
}

export interface GamesResponse {
  games: ChessComGame[];
}

export interface GameAnalysis {
  game: ChessComGame;
  moves: MoveAnalysis[];
  averageAccuracy: number;
  blunders: number;
  mistakes: number;
  inaccuracies: number;
  opening?: OpeningInfo;
}

export interface MoveAnalysis {
  move: string;
  evaluation: number; // in centipawns
  evaluationBefore: number;
  evaluationAfter: number;
  centipawnLoss: number;
  moveNumber: number;
  color: 'white' | 'black';
  classification: 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
}

export interface OpeningInfo {
  eco: string;
  name: string;
  moves: string;
}

export interface GameStats {
  total: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  lossRate: number;
  drawRate: number;
  asWhite: {
    total: number;
    wins: number;
    losses: number;
    draws: number;
  };
  asBlack: {
    total: number;
    wins: number;
    losses: number;
    draws: number;
  };
  averageHeroRating: number,
  averageOpponentRating: number,
}

export interface AccuracyStats {
  overall: number;
  inWins: number;
  inLosses: number;
  inDraws: number;
  byMoveNumber: { moveNumber: number; accuracy: number }[];
}

export interface OpponentRatingStats {
  ratingRange: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface EndReason {
  reason: string;
  count: number;
  percentage: number;
}

export interface MoveTreeNode {
  name: string;
  move: string;
  count: number;
  children?: MoveTreeNode[];
  attributes?: {
    frequency: number;
  };
}

export interface OpeningStats {
  eco: string;
  name: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  drawRate: number;
  lossRate: number;
  winLossRate: number;
  averageAccuracy?: number;
}

export interface FilterOptions {
  showTotal: boolean;
  showWhite: boolean;
  showBlack: boolean;
  showWins: boolean;
  showLosses: boolean;
  showDraws: boolean;
}
