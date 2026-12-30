import { expect, it } from "vitest";
import { formatTimeAgo } from "./format";

it("formats how long ago something was", () => {
  const minute = 60_000;
  expect(formatTimeAgo(0, 30_000)).toBe("just now");
  expect(formatTimeAgo(0, minute)).toBe("1 minute ago");
  expect(formatTimeAgo(0, 119 * minute)).toBe("1 hour ago");
  expect(formatTimeAgo(0, 3 * 24 * 60 * minute)).toBe("3 days ago");
});
