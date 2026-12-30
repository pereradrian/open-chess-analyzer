import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const API = "https://api.chess.com/pub/player/me/games";
const OLD = `${API}/2024/04`;
const CURRENT = `${API}/2024/05`;

/** What Chess.com has, by URL */
let remote: Record<string, unknown[]>;
let requests: string[];

function game(uuid: string, rules = "chess") {
  return {
    uuid,
    rules,
    pgn: '[Result "1-0"]\n[Termination "Me won by resignation"]\n\n1. e4 e5 1-0',
    tcn: "mC0K",
    white: { username: "Me", rating: 1500, result: "win", "@id": "" },
    black: { username: "Other", rating: 1500, result: "resigned", "@id": "" },
  };
}

/** Load the app again, as if the page had been reloaded */
async function openPage() {
  vi.resetModules();
  const { PlayerGamesService } = await import("./playerGames");
  return new PlayerGamesService();
}

const downloads = () => requests.filter(url => !url.endsWith("/archives"));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: Date.UTC(2024, 4, 20) });
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.spyOn(console, "warn").mockImplementation(() => {});
  remote = {
    [OLD]: [game("a"), game("variant", "chess960")],
    [CURRENT]: [game("b")],
  };
  requests = [];
  vi.stubGlobal("fetch", async (url: string) => {
    requests.push(url);
    if (url === `${API}/archives`)
      return Response.json({ archives: Object.keys(remote) });
    if (remote[url]) return Response.json({ games: remote[url] });
    return new Response(null, { status: 404 });
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("PlayerGamesService", () => {
  it("opens a saved player without downloading anything", async () => {
    await (await openPage()).update("ME");
    requests = [];

    const page = await openPage();
    const result = await page.open("me");
    expect(result?.games.map(g => g.uuid)).toEqual(["a", "b"]);
    expect(result?.games[0]).toMatchObject({
      hero: "Me",
      result: "1-0",
      black: { result: "loss" },
    });
    expect(result?.player).toMatchObject({ name: "Me", games: 2, saved: true });
    expect(await page.listPlayers()).toHaveLength(1);
    expect(requests).toEqual([]);
  });

  it("downloads again only the month that was not over", async () => {
    await (await openPage()).update("me");
    requests = [];
    remote[CURRENT].push(game("c"));

    const page = await openPage();
    const before = await page.open("me");
    const after = await page.update("me");
    expect(downloads()).toEqual([CURRENT]);
    expect(after?.games.map(g => g.uuid)).toEqual(["a", "b", "c"]);
    // The same object, so its opening is not calculated again
    expect(after?.games[0]).toBe(before?.games[0]);
  });

  it("downloads a month once more after it ends, and then never again", async () => {
    await (await openPage()).update("me");
    vi.setSystemTime(Date.UTC(2024, 5, 10));
    requests = [];
    await (await openPage()).update("me");
    await (await openPage()).update("me");
    expect(downloads()).toEqual([CURRENT]);
  });

  it("continues a download that was interrupted", async () => {
    let cancelled = false;
    const result = await (
      await openPage()
    ).update("me", {
      isCancelled: () => cancelled,
      onProgress: () => (cancelled = true),
    });
    expect(result).toBeNull();
    requests = [];

    const page = await openPage();
    expect(await page.open("me")).toBeNull();
    expect(await page.listPlayers()).toMatchObject([
      { id: "me", games: 1, updatedAt: null },
    ]);
    expect((await page.update("me"))?.games).toHaveLength(2);
    expect(downloads()).toEqual([CURRENT]);
  });

  it("deletes one player without touching the others", async () => {
    const page = await openPage();
    await page.update("me");
    const { gameStore } = await import("./gameStore");
    const other = { id: "me2", name: "Me2", games: 1, bytes: 1, updatedAt: 1 };
    await gameStore.save(other, {
      playerId: "me2",
      url: OLD,
      games: [],
      bytes: 1,
      downloadedAt: 1,
    });

    await page.deletePlayer("me");
    expect(await gameStore.getMonths("me")).toEqual([]);
    expect(await gameStore.getMonths("me2")).toHaveLength(1);
    expect(await page.listPlayers()).toMatchObject([{ id: "me2" }]);

    await page.deleteAll();
    expect(await page.listPlayers()).toEqual([]);
  });

  it("works without storage", async () => {
    vi.stubGlobal("indexedDB", undefined);
    const page = await openPage();
    expect((await page.update("me"))?.player).toMatchObject({
      games: 2,
      saved: false,
    });
    expect((await page.open("me"))?.games).toHaveLength(2);
    expect(await page.listPlayers()).toHaveLength(1);
    await page.deletePlayer("me");
    expect(await page.listPlayers()).toEqual([]);
  });

  it("works when the storage is full", async () => {
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    const result = await (await openPage()).update("me");
    expect(result?.player).toMatchObject({ games: 2, saved: false });
  });
});
