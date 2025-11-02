import { ChessComGame, GameStats, AccuracyStats, OpponentRatingStats, EndReason } from '@/types/chess';

export class EvolutionData {
  data: Array<{
        gameNumber: number;
        wins: number;
        losses: number;
        draws: number;
        winRate: number;
        lossRate: number;
        averageHeroRating: number;
        averageOpponentRating: number;
      }> = [];
  maxAverageHeroRating: number = -Infinity;
  minAverageHeroRating: number = Infinity;
  maxAverageOpponentRating: number = -Infinity;
  minAverageOpponentRating: number = Infinity;
  maxRating: number = -Infinity;
  minRating: number = Infinity;
  maxWinRate: number = -Infinity;
  minWinRate: number = Infinity;
  maxLossRate: number = -Infinity;
  minLossRate: number = Infinity;
  maxRate: number = -Infinity;
  minRate: number = Infinity;

  push(data: { gameNumber: number;wins: number; losses: number; draws: number;
                winRate: number; lossRate: number;
                averageHeroRating: number; averageOpponentRating : number }) {
    this.data.push(data)
  }
  fit() {
    // Average rating
    this.maxAverageHeroRating = this.data.reduce((maxAverageHeroRating, data) => data.averageHeroRating > maxAverageHeroRating ? data.averageHeroRating : maxAverageHeroRating, this.maxAverageHeroRating)
    this.minAverageHeroRating = this.data.reduce((minAverageHeroRating, data) => data.averageHeroRating < minAverageHeroRating ? data.averageHeroRating : minAverageHeroRating, this.minAverageHeroRating)
    
    this.maxAverageOpponentRating = this.data.reduce((maxAverageOpponentRating, data) => data.averageOpponentRating > maxAverageOpponentRating ? data.averageOpponentRating : maxAverageOpponentRating, this.maxAverageOpponentRating)
    this.minAverageOpponentRating = this.data.reduce((minAverageOpponentRating, data) => data.averageOpponentRating < minAverageOpponentRating ? data.averageOpponentRating : minAverageOpponentRating, this.minAverageOpponentRating)

    this.maxRating = this.maxAverageHeroRating > this.maxAverageOpponentRating ? this.maxAverageHeroRating: this.maxAverageOpponentRating;
    this.minRating = this.minAverageHeroRating < this.minAverageOpponentRating ? this.minAverageHeroRating: this.minAverageOpponentRating;

    // win rate
    this.maxWinRate = this.data.reduce((maxWinRate, value) => value.winRate > maxWinRate ? value.winRate : maxWinRate, this.maxWinRate)
    this.minWinRate = this.data.reduce((minWinRate, value) => value.winRate < minWinRate ? value.winRate : minWinRate, this.minWinRate)

    this.maxLossRate = this.data.reduce((maxLossRate, value) => value.lossRate > maxLossRate ? value.lossRate : maxLossRate, this.maxLossRate)
    this.minLossRate = this.data.reduce((minLossRate, value) => value.lossRate < minLossRate ? value.lossRate : minLossRate, this.minLossRate)

    
    this.maxRate = this.maxWinRate > this.maxLossRate ? this.maxWinRate: this.maxLossRate;
    this.minRate = this.minWinRate < this.minLossRate ? this.minWinRate: this.minLossRate;
  }
}

export class TotalMatchesStats {
  bucketSize = 10;
  colors = ["white", "black"];
  results = ["win", "draw", "loss"];
  totalResults = this.colors.reduce((acc, color) => {
    acc[color] = this.results.reduce((inner, result) => {
      inner[result] = 0;
      return inner;
    }, {} as Record<string, number>);
    return acc;
  }, {} as Record<string, Record<string, number>>);
  totalReasons = this.colors.reduce((acc, color) => {
    acc[color] = this.results.reduce((inner, result) => {
      inner[result] = {};
      return inner;
    }, {} as Record<string, Record<string, number>>);
    return acc;
  }, {} as Record<string, Record<string, Record<string, number>>>);
  evolutionData: EvolutionData = new EvolutionData();

  /**
   * Calculate game statistics from a list of games
   */
  calculateGameStats(games: ChessComGame[], cummulativeGames: ChessComGame[]): GameStats {
    const stats: GameStats = {
      total: cummulativeGames.length,
      wins: 0,
      losses: 0,
      draws: 0,
      winRate: 0,
      lossRate: 0,
      drawRate: 0,
      asWhite: {
        total: 0,
        wins: 0,
        losses: 0,
        draws: 0,
      },
      asBlack: {
        total: 0,
        wins: 0,
        losses: 0,
        draws: 0,
      },
      averageHeroRating: 0,
      averageOpponentRating: 0,
    };

    games.forEach(game => {
      const isWhite = game.white.username.toLowerCase() === game.hero.toLowerCase();
      stats.averageHeroRating += isWhite ? game.white.rating : game.black.rating;
      stats.averageOpponentRating += isWhite ? game.black.rating : game.white.rating;
    })

    cummulativeGames.forEach(game => {
      const isWhite = game.white.username.toLowerCase() === game.hero.toLowerCase();
      const playerResult = isWhite ? game.white.result : game.black.result;

      // Count by color
      if (isWhite) {
        stats.asWhite.total++;
      } else {
        stats.asBlack.total++;
      }

      // Count results
      if (playerResult === 'win') {
        stats.wins++;
        if (isWhite) stats.asWhite.wins++;
        else stats.asBlack.wins++;
      } else if (playerResult === 'loss') {
        stats.losses++;
        if (isWhite) stats.asWhite.losses++;
        else stats.asBlack.losses++;
      } else {
        stats.draws++;
        if (isWhite) stats.asWhite.draws++;
        else stats.asBlack.draws++;
      }
    });

    // Calculate rates
    if (stats.total > 0) {
      stats.winRate = (stats.wins / stats.total) * 100;
      stats.lossRate = (stats.losses / stats.total) * 100;
      stats.drawRate = (stats.draws / stats.total) * 100;
    }

    // Compute average ratings
    stats.averageHeroRating /= games.length
    stats.averageOpponentRating /= games.length

    return stats;
  }

  /**
   * Calculate temporal evolution of results
   */
  calculateTemporalEvolution(games: ChessComGame[]) {
    const sortedGames = [...games].sort((a, b) => a.end_time - b.end_time);
    
    for (let indexBucket = 0; indexBucket < sortedGames.length; indexBucket += this.bucketSize) {
      const cummulativeBucket = sortedGames.slice(0, indexBucket + this.bucketSize);
      const bucket = sortedGames.slice(indexBucket, indexBucket + this.bucketSize);
      const stats = this.calculateGameStats(bucket, cummulativeBucket);

      this.evolutionData.push({
        gameNumber: indexBucket + this.bucketSize,
        wins: stats.wins,
        losses: stats.losses,
        draws: stats.draws,
        winRate: stats.winRate,
        lossRate: stats.lossRate,
        averageHeroRating: stats.averageHeroRating,
        averageOpponentRating: stats.averageOpponentRating,
      });
    }
    this.evolutionData.fit()
  }

  accountReason(isWhite: boolean, result: string, reason: string) {
    const color = isWhite ? "white" : "black"
    this.totalResults[color][result]++;
    this.totalReasons[color][result][reason] = (this.totalReasons[color][result][reason] || 0) + 1;
  }

  getReasonsAsColorByResult(color: string, result: string): Record<string, number> {
    return this.totalReasons[color][result]
  }

  getRateAsColorByResult(color: string, result: string) : number {
    return this.getTotalAsColorByResult(color, result) / this.getTotalAsColor(color)
  }

  getTotalAsColorByResult(color: string, result: string) {
    return this.totalResults[color][result];
  }

  getTotalByResult(result: string) : number{
    return this.colors.map(color => this.getTotalAsColorByResult(color, result)).reduce((sum, value) => sum + value, 0);
  }

  getRateByResult(result: string) : number {
    return this.getTotalByResult(result) / this.getTotal()
  }

  getTotalAsColor(color: string): number {
    return Object.values(this.totalResults[color]).reduce((sum, value) => sum + value, 0);
  }

  getTotal() : number {
    return Object.values(this.totalResults).reduce((totalSum, totalResultByColor) => {
      return totalSum + Object.values(totalResultByColor).reduce((sum, value) => sum + value, 0);
    }, 0);
  }

  getReasonsDataAsColorByResult(color: string, result: string): any[] {
    const total = this.getTotalAsColorByResult(color, result)
    return Object.entries(this.getReasonsAsColorByResult(color, result)).map(([reason, count]) => {
      return {
        reason: reason,
        count: count,
        percentage: count / total * 100.0
      }
    })
  }

  getReasonsByResult(result: string): Record<string, number> {
    const combined: Record<string, number> = {};

    for (const color of this.colors) {
      const reasons = this.totalReasons[color][result];

      for (const [reason, count] of Object.entries(reasons)) {
        combined[reason] = (combined[reason] || 0) + count;
      }
    }

    return combined;
  }

  getReasonsDataByResult(result: string): any[] {
    const total = this.getTotalByResult(result)
    return Object.entries(this.getReasonsByResult(result)).map(([reason, count]) => {
      return {
        reason: reason,
        count: count,
        percentage: count / total * 100.0
      }
    })
  }
}

export class StatsCalculator {

  /**
   * Calculate accuracy statistics from games
   */
  static calculateAccuracyStats(games: ChessComGame[], playerUsername: string): AccuracyStats {
    const stats: AccuracyStats = {
      overall: 0,
      inWins: 0,
      inLosses: 0,
      inDraws: 0,
      byMoveNumber: [],
    };

    let totalAccuracy = 0;
    let winAccuracy = 0;
    let lossAccuracy = 0;
    let drawAccuracy = 0;
    let winCount = 0;
    let lossCount = 0;
    let drawCount = 0;
    let gamesWithAccuracy = 0;

    games.forEach(game => {
      const isWhite = game.white.username.toLowerCase() === playerUsername.toLowerCase();
      const playerResult = isWhite ? game.white.result : game.black.result;
      const accuracy = isWhite ? game.accuracies?.white : game.accuracies?.black;

      if (accuracy !== undefined) {
        totalAccuracy += accuracy;
        gamesWithAccuracy++;

        if (playerResult === 'win') {
          winAccuracy += accuracy;
          winCount++;
        } else if (playerResult === 'checkmated' || playerResult === 'resigned' ||
          playerResult === 'timeout' || playerResult === 'abandoned') {
          lossAccuracy += accuracy;
          lossCount++;
        } else {
          drawAccuracy += accuracy;
          drawCount++;
        }
      }
    });

    if (gamesWithAccuracy > 0) {
      stats.overall = totalAccuracy / gamesWithAccuracy;
    }
    if (winCount > 0) {
      stats.inWins = winAccuracy / winCount;
    }
    if (lossCount > 0) {
      stats.inLosses = lossAccuracy / lossCount;
    }
    if (drawCount > 0) {
      stats.inDraws = drawAccuracy / drawCount;
    }

    return stats;
  }

  /**
   * Group games by opponent rating ranges
   */
  static calculateOpponentRatingStats(
    games: ChessComGame[],
    playerUsername: string,
    rangeSize: number = 200
  ): OpponentRatingStats[] {
    const ratingGroups: Record<string, {
      games: number;
      wins: number;
      losses: number;
      draws: number;
    }> = {};

    games.forEach(game => {
      const isWhite = game.white.username.toLowerCase() === playerUsername.toLowerCase();
      const opponentRating = isWhite ? game.black.rating : game.white.rating;
      const playerResult = isWhite ? game.white.result : game.black.result;

      const rangeStart = Math.floor(opponentRating / rangeSize) * rangeSize;
      const rangeEnd = rangeStart + rangeSize - 1;
      const rangeKey = `${rangeStart}-${rangeEnd}`;

      if (!ratingGroups[rangeKey]) {
        ratingGroups[rangeKey] = { games: 0, wins: 0, losses: 0, draws: 0 };
      }

      ratingGroups[rangeKey].games++;

      if (playerResult === 'win') {
        ratingGroups[rangeKey].wins++;
      } else if (playerResult === 'checkmated' || playerResult === 'resigned' ||
        playerResult === 'timeout' || playerResult === 'abandoned') {
        ratingGroups[rangeKey].losses++;
      } else {
        ratingGroups[rangeKey].draws++;
      }
    });

    return Object.entries(ratingGroups)
      .map(([range, data]) => ({
        ratingRange: range,
        ...data,
        winRate: (data.wins / data.games) * 100,
      }))
      .sort((a, b) => {
        const aStart = parseInt(a.ratingRange.split('-')[0]);
        const bStart = parseInt(b.ratingRange.split('-')[0]);
        return aStart - bStart;
      });
  }

  /**
   * Extract end reasons from games
   */
  static calculateEndReasons(games: ChessComGame[]): TotalMatchesStats {


    const formatReason = (termination: string): string => {
      if (termination.includes("game drawn by")) {
        return termination.split("game drawn by")[1].trim()
      }
      else if (termination.includes("abandoned")) {
        return "abandoned"
      }
      else if (termination.includes("won by")) {
        return termination.split("won by")[1].trim()
      }
      else if (termination.includes("won")) {
        return termination.split("won")[1].trim()
      }
      else {
        return termination
      }
    }

    const totalMatchesStats = new TotalMatchesStats();

    games.forEach(game => {
      const isWhite = game.white.username.toLowerCase() === game.hero.toLowerCase();
      const termination = game.termination.toLowerCase()
      const isWin = (isWhite && game.white.result === 'win') || (!isWhite && game.black.result === 'win')
      const isLoss = (isWhite && game.white.result === 'loss') || (!isWhite && game.black.result === 'loss')
      const isDraw = !isWin && !isLoss
      const reason = formatReason(termination)

      if (isDraw) {
        totalMatchesStats.accountReason(isWhite, "draw", reason)
      }
      else {
        if (isWin) {
          totalMatchesStats.accountReason(isWhite, "win", reason)
        }
        else if (isLoss) {
          totalMatchesStats.accountReason(isWhite, "loss", reason)
        }
      }
    });
    totalMatchesStats.calculateTemporalEvolution(games)
    return totalMatchesStats;
  }

}
