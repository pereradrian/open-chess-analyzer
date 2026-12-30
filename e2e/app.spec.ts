import { expect, test, type Page } from "@playwright/test";
import { mockChessCom } from "./chessCom";

// The offline tests are in offline.spec.ts
test.use({ serviceWorkers: "block" });

let requests: string[];

test.beforeEach(async ({ context, page }) => {
  requests = await mockChessCom(context);
  await page.goto("/");
});

async function load(page: Page, username: string, games: number) {
  await page.getByLabel("Chess.com username").fill(username);
  await page.getByRole("button", { name: "Analyze Games" }).click();
  await expect(page.getByText(`${games} games loaded`)).toBeVisible();
}

test("shows the statistics of a player", async ({ page }) => {
  const errors: Error[] = [];
  page.on("pageerror", error => errors.push(error));

  await load(page, "alice", 40);
  await expect(page.getByText("Global results")).toBeVisible();
  await expect(page.getByText("Ruy Lopez").first()).toBeVisible();
  await page.getByRole("tab", { name: /Rapid/ }).click();
  await expect(page.getByText("Global results")).toBeVisible();

  // Nothing may be wider than the screen
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test("explains that a player does not exist", async ({ page }) => {
  await page.getByLabel("Chess.com username").fill("nobody");
  await page.getByRole("button", { name: "Analyze Games" }).click();
  await expect(page.getByText('"nobody" not found')).toBeVisible();
});

test("keeps the games, switches between players and deletes them", async ({
  page,
}) => {
  await load(page, "alice", 40);
  await load(page, "bob", 8);
  await page.reload();
  requests.length = 0;

  const saved = page.getByRole("group", { name: "Saved players" });
  await saved.getByRole("button", { name: /alice/ }).click();
  await expect(page.getByText("40 games loaded")).toBeVisible();
  await saved.getByRole("button", { name: /bob/ }).click();
  await expect(page.getByText("8 games loaded")).toBeVisible();
  expect(requests).toEqual([]);

  await saved.getByRole("button", { name: "Manage" }).click();
  await page.getByRole("button", { name: "Delete bob" }).click();
  await page.getByRole("button", { name: "Confirm: delete bob" }).click();
  await page.keyboard.press("Escape");
  await expect(saved.getByRole("button", { name: /bob/ })).toHaveCount(0);
  await expect(saved.getByRole("button", { name: /alice/ })).toBeVisible();
});

test("exports to PDF", async ({ page }) => {
  await load(page, "alice", 40);
  await expect(page.getByText("Ruy Lopez").first()).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export to PDF" }).click();
  expect((await download).suggestedFilename()).toBe("chess-analysis-alice.pdf");
});
