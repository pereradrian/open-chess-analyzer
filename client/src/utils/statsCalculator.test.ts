import { describe, expect, it } from "vitest";
import type { ChessComGame } from "../types/chess";
import { StatsCalculator } from "./statsCalculator";

function game(mine: number, theirs: number, result: string): ChessComGame {
  const me = { username: "Me", rating: mine, result, "@id": "" };
  const other = { username: "Other", rating: theirs, result: "", "@id": "" };
  return {
    hero: "me",
    white: other,
    black: me,
    time_class: "blitz",
    end_time: 0,
  } as ChessComGame;
}

describe("calculateOpponentRatingStats", () => {
  it("groups by the opponent's rating", () => {
    const stats = StatsCalculator.calculateOpponentRatingStats(
      [
        game(1500, 1610, "win"),
        game(1500, 1450, "loss"),
        game(1500, 1799, "draw"),
      ],
      "rating"
    );
    expect(stats).toMatchObject([
      { ratingRange: "1400-1599", games: 1, losses: 1, winRate: 0 },
      { ratingRange: "1600-1799", games: 2, wins: 1, draws: 1, winRate: 50 },
    ]);
  });

  it("groups by rating difference, joining the extremes", () => {
    const differences = [900, 300, 299, 0, -1, -50, -51, -300, -301, -900];
    const stats = StatsCalculator.calculateOpponentRatingStats(
      differences.map(d => game(1500, 1500 + d, "win")),
      "difference"
    );
    expect(stats.map(s => [s.ratingRange, s.games])).toEqual([
      ["Below -300", 2],
      ["-300 to -251", 1],
      ["-100 to -51", 1],
      ["-50 to -1", 2],
      ["0 to +49", 1],
      ["+250 to +299", 1],
      ["+300 or more", 2],
    ]);
  });

  it("compares the ratings from before each game", () => {
    // Equal opponents: the winner gains 8 points and the loser drops 8
    const stats = StatsCalculator.calculateOpponentRatingStats(
      [
        { ...game(1500, 1500, "draw"), end_time: 1 },
        { ...game(1508, 1492, "win"), end_time: 2 },
        { ...game(1500, 1516, "loss"), end_time: 3 },
      ],
      "difference"
    );
    expect(stats).toMatchObject([{ ratingRange: "0 to +49", games: 3 }]);
  });
});
