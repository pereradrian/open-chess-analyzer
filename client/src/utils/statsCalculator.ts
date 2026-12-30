import { ChessComGame, GameStats, OpponentRatingStats } from "@/types/chess";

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

  push(data: {
    gameNumber: number;
    wins: number;
    losses: number;
    draws: number;
    winRate: number;
    lossRate: number;
    averageHeroRating: number;
    averageOpponentRating: number;
  }) {
    this.data.push(data);
  }
  fit() {
    // Average rating
    this.maxAverageHeroRating = this.data.reduce(
      (maxAverageHeroRating, data) =>
        data.averageHeroRating > maxAverageHeroRating
          ? data.averageHeroRating
          : maxAverageHeroRating,
      this.maxAverageHeroRating
    );
    this.minAverageHeroRating = this.data.reduce(
      (minAverageHeroRating, data) =>
        data.averageHeroRating < minAverageHeroRating
          ? data.averageHeroRating
          : minAverageHeroRating,
      this.minAverageHeroRating
    );

    this.maxAverageOpponentRating = this.data.reduce(
      (maxAverageOpponentRating, data) =>
        data.averageOpponentRating > maxAverageOpponentRating
          ? data.averageOpponentRating
          : maxAverageOpponentRating,
      this.maxAverageOpponentRating
    );
    this.minAverageOpponentRating = this.data.reduce(
      (minAverageOpponentRating, data) =>
        data.averageOpponentRating < minAverageOpponentRating
          ? data.averageOpponentRating
          : minAverageOpponentRating,
      this.minAverageOpponentRating
    );

    this.maxRating =
      this.maxAverageHeroRating > this.maxAverageOpponentRating
        ? this.maxAverageHeroRating
        : this.maxAverageOpponentRating;
    this.minRating =
      this.minAverageHeroRating < this.minAverageOpponentRating
        ? this.minAverageHeroRating
        : this.minAverageOpponentRating;

    // win rate
    this.maxWinRate = this.data.reduce(
      (maxWinRate, value) =>
        value.winRate > maxWinRate ? value.winRate : maxWinRate,
      this.maxWinRate
    );
    this.minWinRate = this.data.reduce(
      (minWinRate, value) =>
        value.winRate < minWinRate ? value.winRate : minWinRate,
      this.minWinRate
    );

    this.maxLossRate = this.data.reduce(
      (maxLossRate, value) =>
        value.lossRate > maxLossRate ? value.lossRate : maxLossRate,
      this.maxLossRate
    );
    this.minLossRate = this.data.reduce(
      (minLossRate, value) =>
        value.lossRate < minLossRate ? value.lossRate : minLossRate,
      this.minLossRate
    );

    this.maxRate =
      this.maxWinRate > this.maxLossRate ? this.maxWinRate : this.maxLossRate;
    this.minRate =
      this.minWinRate < this.minLossRate ? this.minWinRate : this.minLossRate;
  }
}

export class TotalMatchesStats {
  bucketSize = 10;
  colors = ["white", "black"];
  results = ["win", "draw", "loss"];
  totalResults = this.colors.reduce(
    (acc, color) => {
      acc[color] = this.results.reduce(
        (inner, result) => {
          inner[result] = 0;
          return inner;
        },
        {} as Record<string, number>
      );
      return acc;
    },
    {} as Record<string, Record<string, number>>
  );
  totalReasons = this.colors.reduce(
    (acc, color) => {
      acc[color] = this.results.reduce(
        (inner, result) => {
          inner[result] = {};
          return inner;
        },
        {} as Record<string, Record<string, number>>
      );
      return acc;
    },
    {} as Record<string, Record<string, Record<string, number>>>
  );
  evolutionData: EvolutionData = new EvolutionData();

  /**
   * Calculate game statistics from a list of games
   */
  calculateGameStats(
    games: ChessComGame[],
    cummulativeGames: ChessComGame[]
  ): GameStats {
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
      const isWhite =
        game.white.username.toLowerCase() === game.hero.toLowerCase();
      stats.averageHeroRating += isWhite
        ? game.white.rating
        : game.black.rating;
      stats.averageOpponentRating += isWhite
        ? game.black.rating
        : game.white.rating;
    });

    cummulativeGames.forEach(game => {
      const isWhite =
        game.white.username.toLowerCase() === game.hero.toLowerCase();
      const playerResult = isWhite ? game.white.result : game.black.result;

      // Count by color
      if (isWhite) {
        stats.asWhite.total++;
      } else {
        stats.asBlack.total++;
      }

      // Count results
      if (playerResult === "win") {
        stats.wins++;
        if (isWhite) stats.asWhite.wins++;
        else stats.asBlack.wins++;
      } else if (playerResult === "loss") {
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
    stats.averageHeroRating /= games.length;
    stats.averageOpponentRating /= games.length;

    return stats;
  }

  /**
   * Calculate temporal evolution of results
   */
  calculateTemporalEvolution(games: ChessComGame[]) {
    const sortedGames = [...games].sort((a, b) => a.end_time - b.end_time);

    for (
      let indexBucket = 0;
      indexBucket < sortedGames.length;
      indexBucket += this.bucketSize
    ) {
      const cummulativeBucket = sortedGames.slice(
        0,
        indexBucket + this.bucketSize
      );
      const bucket = sortedGames.slice(
        indexBucket,
        indexBucket + this.bucketSize
      );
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
    this.evolutionData.fit();
  }

  accountReason(isWhite: boolean, result: string, reason: string) {
    const color = isWhite ? "white" : "black";
    this.totalResults[color][result]++;
    this.totalReasons[color][result][reason] =
      (this.totalReasons[color][result][reason] || 0) + 1;
  }

  getReasonsAsColorByResult(
    color: string,
    result: string
  ): Record<string, number> {
    return this.totalReasons[color][result];
  }

  getRateAsColorByResult(color: string, result: string): number {
    return (
      this.getTotalAsColorByResult(color, result) / this.getTotalAsColor(color)
    );
  }

  getTotalAsColorByResult(color: string, result: string) {
    return this.totalResults[color][result];
  }

  getTotalByResult(result: string): number {
    return this.colors
      .map(color => this.getTotalAsColorByResult(color, result))
      .reduce((sum, value) => sum + value, 0);
  }

  getRateByResult(result: string): number {
    return this.getTotalByResult(result) / this.getTotal();
  }

  getTotalAsColor(color: string): number {
    return Object.values(this.totalResults[color]).reduce(
      (sum, value) => sum + value,
      0
    );
  }

  getTotal(): number {
    return Object.values(this.totalResults).reduce(
      (totalSum, totalResultByColor) => {
        return (
          totalSum +
          Object.values(totalResultByColor).reduce(
            (sum, value) => sum + value,
            0
          )
        );
      },
      0
    );
  }

  getReasonsDataAsColorByResult(color: string, result: string): any[] {
    const total = this.getTotalAsColorByResult(color, result);
    return Object.entries(this.getReasonsAsColorByResult(color, result)).map(
      ([reason, count]) => {
        return {
          reason: reason,
          count: count,
          percentage: (count / total) * 100.0,
        };
      }
    );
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
    const total = this.getTotalByResult(result);
    return Object.entries(this.getReasonsByResult(result)).map(
      ([reason, count]) => {
        return {
          reason: reason,
          count: count,
          percentage: (count / total) * 100.0,
        };
      }
    );
  }
}

const MAX_RATING_DIFFERENCE = 300;
// Most that an established opponent's rating is assumed to change in a game
const MAX_OPPONENT_CHANGE = 16;

/**
 * Opponent's rating minus the player's, before each game.
 *
 * Chess.com reports ratings after the game. Comparing those would make beaten
 * opponents look weaker and winners look stronger. The player's previous game
 * tells how much they gained; the opponent is assumed to have lost the same.
 */
function getRatingDifferences(
  games: ChessComGame[]
): Map<ChessComGame, number> {
  const differences = new Map<ChessComGame, number>();
  const lastRating = new Map<string, number>();
  [...games]
    .sort((a, b) => a.end_time - b.end_time)
    .forEach(game => {
      const isWhite =
        game.white.username.toLowerCase() === game.hero.toLowerCase();
      const [player, opponent] = isWhite
        ? [game.white, game.black]
        : [game.black, game.white];
      // There is a separate rating for each time control
      const before = lastRating.get(game.time_class) ?? player.rating;
      const gained = player.rating - before;
      const opponentLost = Math.min(
        MAX_OPPONENT_CHANGE,
        Math.max(-MAX_OPPONENT_CHANGE, gained)
      );
      differences.set(game, opponent.rating + opponentLost - before);
      lastRating.set(game.time_class, player.rating);
    });
  return differences;
}

export class StatsCalculator {
  /**
   * Group games by the opponent's rating, or by how much higher (+) or lower
   * (-) it was than the player's
   */
  static calculateOpponentRatingStats(
    games: ChessComGame[],
    mode: "rating" | "difference"
  ): OpponentRatingStats[] {
    const rangeSize = mode === "rating" ? 200 : 50;
    const differences =
      mode === "difference" ? getRatingDifferences(games) : null;
    const groups = new Map<
      number,
      { wins: number; draws: number; losses: number }
    >();

    games.forEach(game => {
      const isWhite =
        game.white.username.toLowerCase() === game.hero.toLowerCase();
      const [player, opponent] = isWhite
        ? [game.white, game.black]
        : [game.black, game.white];

      let value = opponent.rating;
      if (differences) {
        // Big differences are rare: count them together at both ends
        value = Math.min(
          MAX_RATING_DIFFERENCE,
          Math.max(-MAX_RATING_DIFFERENCE - 1, differences.get(game)!)
        );
      }
      const start = Math.floor(value / rangeSize) * rangeSize;

      const group = groups.get(start) ?? { wins: 0, draws: 0, losses: 0 };
      groups.set(start, group);
      if (player.result === "win") group.wins++;
      else if (player.result === "loss") group.losses++;
      else group.draws++;
    });

    const formatRange = (start: number) => {
      const end = start + rangeSize - 1;
      if (mode === "rating") return `${start}-${end}`;
      if (start < -MAX_RATING_DIFFERENCE)
        return `Below -${MAX_RATING_DIFFERENCE}`;
      if (start >= MAX_RATING_DIFFERENCE)
        return `+${MAX_RATING_DIFFERENCE} or more`;
      const withSign = (n: number) => (n > 0 ? `+${n}` : `${n}`);
      return `${withSign(start)} to ${withSign(end)}`;
    };

    return Array.from(groups)
      .sort(([a], [b]) => a - b)
      .map(([start, group]) => {
        const total = group.wins + group.draws + group.losses;
        return {
          ratingRange: formatRange(start),
          games: total,
          ...group,
          winRate: (group.wins / total) * 100,
        };
      });
  }

  /**
   * Extract end reasons from games
   */
  static calculateEndReasons(games: ChessComGame[]): TotalMatchesStats {
    const formatReason = (termination: string): string => {
      if (termination.includes("game drawn by")) {
        return termination.split("game drawn by")[1].trim();
      } else if (termination.includes("abandoned")) {
        return "abandoned";
      } else if (termination.includes("won by")) {
        return termination.split("won by")[1].trim();
      } else if (termination.includes("won")) {
        return termination.split("won")[1].trim();
      } else {
        return termination;
      }
    };

    const totalMatchesStats = new TotalMatchesStats();

    games.forEach(game => {
      const isWhite =
        game.white.username.toLowerCase() === game.hero.toLowerCase();
      const termination = game.termination.toLowerCase();
      const isWin =
        (isWhite && game.white.result === "win") ||
        (!isWhite && game.black.result === "win");
      const isLoss =
        (isWhite && game.white.result === "loss") ||
        (!isWhite && game.black.result === "loss");
      const isDraw = !isWin && !isLoss;
      const reason = formatReason(termination);

      if (isDraw) {
        totalMatchesStats.accountReason(isWhite, "draw", reason);
      } else {
        if (isWin) {
          totalMatchesStats.accountReason(isWhite, "win", reason);
        } else if (isLoss) {
          totalMatchesStats.accountReason(isWhite, "loss", reason);
        }
      }
    });
    totalMatchesStats.calculateTemporalEvolution(games);
    return totalMatchesStats;
  }
}
