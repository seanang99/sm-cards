const { test, expect } = require("@playwright/test");
const allVerses = require("../src/resources/memoryVerses.json");

const NIV84_START = "And this is the testimony";

// Placeholder text only: the real versions are licensed and not in this repo.
const mockVersions = async (page, { fetchedAt = new Date().toISOString(), nltStatus = 200 } = {}) => {
  const verses = (name) =>
    Object.fromEntries(
      allVerses.map((v, i) => [
        v.reference,
        { text: `${name} placeholder text`, fumsTokens: [`${name}-${i}`] },
      ])
    );
  const info = (id) => ({ id, name: id, copyright: `© ${id} owner.`, fetchedAt });
  await page.route("**/verses/index.json", (r) => r.fulfill({ json: [info("NIV11"), info("NLT")] }));
  await page.route("**/verses/NIV11.json", (r) => r.fulfill({ json: verses("NIV11") }));
  await page.route("**/verses/NLT.json", (r) =>
    r.fulfill({ status: nltStatus, json: verses("NLT") })
  );
  const trackerLoads = [];
  await page.route("https://pkg.api.bible/**", (r) => {
    trackerLoads.push(r.request().url());
    return r.fulfill({ contentType: "text/javascript", body: "" });
  });
  return trackerLoads;
};
const versionSelect = (page) => page.getByLabel("Bible version");
const firstCard = (page) => page.locator(".study-card").first();

test("switching version changes the text, shows its copyright and is remembered", async ({ page }) => {
  const trackerLoads = await mockVersions(page);
  await page.goto("/");
  await expect(firstCard(page)).toContainText(NIV84_START);
  await expect(versionSelect(page)).toHaveValue("NIV84");
  await expect(firstCard(page).getByRole("heading", { name: "1 John 5:11-12 NIV84" })).toBeVisible();
  expect(trackerLoads).toHaveLength(0);

  await versionSelect(page).selectOption("NLT");
  await expect(firstCard(page)).toContainText("NLT placeholder text");
  await expect(firstCard(page).getByRole("heading", { name: "1 John 5:11-12 NLT" })).toBeVisible();
  await expect(page.getByText("© NLT owner.")).toBeVisible();
  await expect(page.getByRole("link", { name: "API.Bible" })).toBeVisible();
  await expect.poll(() => trackerLoads.length).toBe(1);
  const tracked = await page.evaluate(() => window.fumsData);
  expect(tracked).toHaveLength(1);
  expect(tracked[0][0]).toBe("trackView");
  expect(tracked[0][1]).toHaveLength(5);

  await page.reload();
  await expect(versionSelect(page)).toHaveValue("NLT");
  await expect(firstCard(page)).toContainText("NLT placeholder text");
});

test("answers are checked against the chosen version and kept apart", async ({ page }) => {
  await mockVersions(page);
  await page.goto("/");
  await versionSelect(page).selectOption("NIV11");
  await page.getByRole("button", { name: "Test", exact: true }).click();
  await expect(page.getByRole("heading", { name: "1 John 5:11-12 NIV11" })).toBeVisible();
  await page.getByLabel("Title", { exact: true }).fill("Assurance of Salvation");
  await page.getByLabel("Verse", { exact: true }).fill("NIV11 placeholder text");
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.locator(".test-dot").first()).toHaveAttribute("aria-label", /, correct$/);

  await versionSelect(page).selectOption("NLT");
  await expect(page.getByLabel("Verse", { exact: true })).toHaveValue("");
  await versionSelect(page).selectOption("NIV11");
  await expect(page.locator(".test-dot").first()).toHaveAttribute("aria-label", /, correct$/);
});

test("a verse kept in KJV is labelled KJV until another version is chosen", async ({ page }) => {
  await mockVersions(page);
  const verse = allVerses.find((v) => v.reference === "1 Thessalonians 5:17");
  await page.addInitScript(
    (ids) => localStorage.setItem("selectedVerseIds", ids),
    JSON.stringify([verse.id])
  );
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "1 Thessalonians 5:17 KJV" })).toBeVisible();
  await versionSelect(page).selectOption("NLT");
  await expect(page.getByRole("heading", { name: "1 Thessalonians 5:17 NLT" })).toBeVisible();
});

test("a stalled download is tried again without switching version", async ({ page }) => {
  await mockVersions(page);
  let requests = 0;
  await page.route("**/verses/NLT.json", (r) => {
    requests += 1;
    // The first request never gets an answer.
    return requests === 1 ? undefined : r.fallback();
  });
  await page.goto("/");
  await versionSelect(page).selectOption("NLT");
  await expect(page.getByText("Loading verses")).toBeVisible();
  await expect(firstCard(page)).toContainText("NLT placeholder text", { timeout: 10000 });
});

test("falls back to NIV84 with a message when a version cannot be loaded", async ({ page }) => {
  await mockVersions(page, { nltStatus: 500 });
  await page.goto("/");
  await versionSelect(page).selectOption("NLT");
  await expect(page.getByRole("alert")).toContainText("NLT could not be loaded");
  await expect(versionSelect(page)).toHaveValue("NIV84");
  await expect(firstCard(page)).toContainText(NIV84_START);
});

test("text stored for over 30 days is not offered", async ({ page }) => {
  await mockVersions(page, { fetchedAt: new Date(Date.now() - 31 * 864e5).toISOString() });
  const listLoaded = page.waitForResponse("**/verses/index.json");
  await page.goto("/");
  await listLoaded;
  await expect(firstCard(page)).toContainText(NIV84_START);
  await expect(versionSelect(page)).toHaveCount(0);
});

for (const width of [320, 360, 412]) {
  test(`the nav bar fits a ${width}px phone`, async ({ page }) => {
    await mockVersions(page);
    await page.addInitScript(
      (ids) => localStorage.setItem("selectedVerseIds", ids),
      JSON.stringify(allVerses.map((v) => v.id))
    );
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/");
    await expect(versionSelect(page)).toBeVisible();
    for (const target of [versionSelect(page), page.locator(".pack-selector-btn")]) {
      const box = await target.boundingBox();
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    const bar = await page.locator(".navbar").boundingBox();
    expect(bar.height).toBeLessThan(68);
  });
}
