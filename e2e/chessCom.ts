import type { BrowserContext } from "@playwright/test";

const API = "https://api.chess.com/pub/player";

function game(username: string, index: number) {
  const won = index % 2 === 0;
  const hero = {
    username,
    rating: 1500 + index,
    result: won ? "win" : "resigned",
  };
  const other = {
    username: "Other",
    rating: 1550,
    result: won ? "resigned" : "win",
  };
  const heroIsWhite = index % 4 < 2;
  const result = won === heroIsWhite ? "1-0" : "0-1";
  return {
    uuid: `${username}-${index}`,
    url: `https://www.chess.com/game/live/${index}`,
    rules: "chess",
    time_class: index % 3 === 0 ? "rapid" : "blitz",
    time_control: "180",
    end_time: 1_717_200_000 + index * 3600,
    fen: "",
    pgn: `[Result "${result}"]\n[Termination "${won ? username : "Other"} won by resignation"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ${result}`,
    white: heroIsWhite ? hero : other,
    black: heroIsWhite ? other : hero,
  };
}

/**
 * Answer as Chess.com would, with invented games: "alice" has 40 and "bob" 8,
 * and nobody else exists. Returns the list of requests, to check them.
 */
export async function mockChessCom(context: BrowserContext): Promise<string[]> {
  const players: Record<string, number> = { alice: 40, bob: 8 };
  const requests: string[] = [];
  await context.route(`${API}/**`, route => {
    const url = route.request().url();
    requests.push(url);
    const username = url.slice(API.length + 1).split("/")[0];
    const count = players[username];
    const headers = { "access-control-allow-origin": "*" };
    if (!count) return route.fulfill({ status: 404, json: {}, headers });
    const json = url.endsWith("/archives")
      ? { archives: [`${API}/${username}/games/2024/06`] }
      : { games: Array.from({ length: count }, (_, i) => game(username, i)) };
    return route.fulfill({ json, headers });
  });
  return requests;
}
