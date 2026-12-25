const { test, expect } = require("@playwright/test");
const { selectPacks, openSelector, packCheckbox } = require("./helpers");

const selectorButton = (page) => page.locator(".pack-selector-btn");
const cards = (page) => page.locator(".study-card");
const search = (page) => page.getByLabel("Search reference, title or topic");

test.describe("Choosing verses", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("first-time visitors start with 5 Assurances", async ({ page }) => {
    await expect(cards(page)).toHaveCount(5);
    await expect(selectorButton(page)).toContainText("5 verses");
    await expect(page.getByText("Assurance of Salvation", { exact: true })).toBeVisible();
  });

  test("several packs can be combined, and the selection survives a reload", async ({ page }) => {
    await selectPacks(page, ["5 Assurances", "Prayer"]);
    await expect(cards(page)).toHaveCount(37);
    await page.reload();
    await expect(selectorButton(page)).toContainText("37 verses");
  });

  test("advanced packs stay hidden until asked for", async ({ page }) => {
    await selectorButton(page).click();
    await expect(packCheckbox(page, "TMS 60 - B")).toBeVisible();
    await expect(packCheckbox(page, "Prayer")).toHaveCount(0);
    await page.getByRole("button", { name: "Show more packs (11)" }).click();
    await expect(packCheckbox(page, "Prayer")).toBeVisible();
  });

  test("part of a pack can be selected", async ({ page }) => {
    await selectorButton(page).click();
    await page.getByRole("button", { name: "Choose verses in 5 Assurances" }).click();
    await page.getByRole("checkbox", { name: /^John 16:24/ }).uncheck();
    const pack = packCheckbox(page, "5 Assurances");
    await expect(page.getByText("4 of 5")).toBeVisible();
    expect(await pack.evaluate((el) => el.indeterminate)).toBe(true);
    await page.getByRole("button", { name: "Show 4 verses" }).click();
    await expect(cards(page)).toHaveCount(4);
  });

  test("a topic can be selected within a pack", async ({ page }) => {
    await openSelector(page);
    await page.getByRole("button", { name: "Clear all" }).click();
    await page.getByRole("button", { name: "Choose verses in Prayer" }).click();
    await page.getByRole("checkbox", { name: /^Command of prayer/ }).check();
    await page.getByRole("button", { name: "Show 4 verses" }).click();
    await expect(cards(page)).toHaveCount(4);
  });

  test("search finds references and topics, but not verse text", async ({ page }) => {
    await selectorButton(page).click();
    await search(page).fill("john 16:24");
    await expect(page.getByRole("checkbox", { name: /^John 16:24/ }).first()).toBeVisible();
    await search(page).fill("promises and blessings");
    await expect(packCheckbox(page, "Promises and blessings of prayer")).toBeVisible();
    await search(page).fill("God has given us eternal life");
    await expect(page.getByText(/^Nothing matches/)).toBeVisible();
  });

  test("closing discards changes, and an empty selection cannot be applied", async ({ page }) => {
    await selectorButton(page).click();
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page.getByRole("button", { name: "Select a verse" })).toBeDisabled();
    await page.getByRole("button", { name: "Close" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(cards(page)).toHaveCount(5);
    await selectorButton(page).click();
    await expect(packCheckbox(page, "5 Assurances")).toBeChecked();
  });

  test("the bottom buttons stay fully visible, also above a keyboard", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openSelector(page);
    const apply = page.getByRole("button", { name: "Show 5 verses" });
    await expect(apply).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Clear all" })).toBeInViewport({ ratio: 1 });

    await page.evaluate(() => {
      Object.defineProperty(window.visualViewport, "height", { configurable: true, get: () => 340 });
      window.visualViewport.dispatchEvent(new Event("resize"));
    });
    const box = await apply.boundingBox();
    expect(box.y + box.height).toBeLessThanOrEqual(340);
  });
});

test("the memory game deals new cards when the selection changes", async ({ page }) => {
  await page.goto("/memory");
  await expect(page.locator(".game-grid > *")).toHaveCount(10);
  await selectPacks(page, ["TMS 60 - A"]);
  await expect(page.locator(".game-grid > *")).toHaveCount(24);
});
