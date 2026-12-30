import { describe, expect, it } from "vitest";
import { gameAccuracy, moveAccuracy, winPercent } from "./accuracy.ts";

describe("accuracy", () => {
  it("converts evaluations to win chances", () => {
    expect(winPercent(0)).toBe(50);
    expect(winPercent(300)).toBeGreaterThan(70);
    expect(winPercent(-300)).toBeCloseTo(100 - winPercent(300));
  });

  it("only penalizes moves that lose win chances", () => {
    expect(moveAccuracy(50, 60)).toBe(100);
    expect(moveAccuracy(50, 45)).toBeLessThan(100);
    expect(moveAccuracy(100, 0)).toBeLessThan(1);
  });

  it("blames the side that blundered", () => {
    // White's third move loses a queen; everything else holds the balance
    const result = gameAccuracy([15, 15, 15, 15, -900, -900, -900, -900]);
    expect(result.black).toBe(100);
    expect(result.white).toBeLessThan(70);
    expect(result.moves[4]).toBeLessThan(20);
  });

  it("returns null for a side that did not move", () => {
    expect(gameAccuracy([15])).toMatchObject({ white: 100, black: null });
    expect(gameAccuracy([])).toMatchObject({ white: null, black: null });
  });
});
