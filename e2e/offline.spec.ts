import { statSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { mockChessCom } from "./chessCom";

test.skip(
  ({ browserName }) => browserName !== "chromium",
  "Playwright only supports service workers in Chromium"
);

async function exportPdf(page: Page): Promise<number> {
  await expect(page.getByText("Ruy Lopez").first()).toBeVisible();
  await page.waitForTimeout(2000); // The charts are animated
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export to PDF" }).click();
  return statSync(await (await download).path()).size;
}

test("can be installed, and works without a connection", async ({
  context,
  page,
}) => {
  await mockChessCom(context);
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);

  const devtools = await context.newCDPSession(page);
  const { installabilityErrors } = await devtools.send(
    "Page.getInstallabilityErrors"
  );
  // Tests run in a private window, which cannot install anything
  expect(
    installabilityErrors.filter(({ errorId }) => errorId !== "in-incognito")
  ).toEqual([]);

  await page.getByLabel("Chess.com username").fill("alice");
  await page.getByRole("button", { name: "Analyze Games" }).click();
  const online = await exportPdf(page);

  await context.setOffline(true);
  // Otherwise the invented Chess.com would still answer
  await context.unrouteAll();
  await page.reload();
  await page.getByRole("button", { name: /^alice/ }).click();
  await expect(page.getByText("40 games loaded")).toBeVisible();
  // It once lost its colors and layout, which also changes the size
  const offline = await exportPdf(page);
  expect(Math.abs(offline / online - 1)).toBeLessThan(0.01);

  await page.getByLabel("Chess.com username").fill("bob");
  await page.getByRole("button", { name: "Analyze Games" }).click();
  await expect(page.getByText("Could not connect to Chess.com")).toBeVisible();
});
