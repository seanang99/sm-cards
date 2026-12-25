const { test, expect } = require("@playwright/test");
const { selectPacks } = require("./helpers");

test("study mode lists every selected verse, and switching modes keeps test answers", async ({ page }) => {
  await page.goto("/");
  await selectPacks(page, ["5 Assurances"]);
  await expect(page.locator(".study-card")).toHaveCount(5);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  ).toBe(true);

  const mode = page.getByRole("group", { name: "Mode" });
  await mode.getByRole("button", { name: "Test" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Draft");
  await mode.getByRole("button", { name: "Study" }).click();
  await expect(page.locator(".study-card")).toHaveCount(5);
  await mode.getByRole("button", { name: "Test" }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Draft");
});
