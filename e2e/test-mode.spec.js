const { test, expect } = require("@playwright/test");
const { selectPacks } = require("./helpers");

// "Assurance of Salvation" from the "5 Assurances" pack (src/resources/memoryVerses.json)
const REFERENCE = "1 John 5:11-12";
const CORRECT_TITLE = "Assurance of Salvation";
const CORRECT_VERSE =
  "And this is the testimony: God has given us eternal life, and this life is in his Son. He who has the Son has life; he who does not have the Son of God does not have life.";

const button = (page, name) => page.getByRole("button", { name, exact: true });
const titleField = (page) => page.getByLabel("Title", { exact: true });
const verseField = (page) => page.getByLabel("Verse", { exact: true });
const heading = (page) => page.getByRole("heading", { level: 1 });

const answer = async (page, title, verse) => {
  await titleField(page).fill(title);
  await verseField(page).fill(verse);
  await button(page, "Check").click();
};

const setOption = async (page, label) => {
  await button(page, "Test options").click();
  await page.getByLabel(label).check();
  await button(page, "Test options").click();
};

const openTestMode = async (page, packs) => {
  await page.goto("/");
  await selectPacks(page, packs);
  await button(page, "Test").click();
};

test.describe("Test mode", () => {
  test.beforeEach(async ({ page }) => {
    await openTestMode(page, ["5 Assurances"]);
    await expect(heading(page)).toHaveText(`${REFERENCE} NIV84`);
  });

  test("checking blank fields shows validation errors", async ({ page }) => {
    await button(page, "Check").click();
    await expect(page.getByText("Title cannot be blank")).toBeVisible();
    await expect(page.getByText("Verse cannot be blank")).toBeVisible();
  });

  test("correct title and verse are both marked correct", async ({ page }) => {
    await answer(page, CORRECT_TITLE, CORRECT_VERSE);
    await expect(page.locator(".feedback")).toHaveText("Correct");
    await expect(page.getByTestId("result-Title")).toContainText("Title: correct");
    await expect(page.getByTestId("result-Verse")).toContainText("Verse: correct");
  });

  test("title and verse are graded separately", async ({ page }) => {
    await answer(page, "Assurance of Victory", CORRECT_VERSE);
    await expect(page.locator(".feedback")).toHaveText("Not quite");
    await expect(page.getByTestId("result-Title")).toContainText("1 word missed, 1 extra or wrong");
    await expect(page.getByTestId("result-Title").locator("mark")).toHaveText("Salvation");
    await expect(page.getByTestId("result-Verse")).toContainText("Verse: correct");
  });

  test("neighbouring missed words share one highlight", async ({ page }) => {
    await answer(page, CORRECT_TITLE, CORRECT_VERSE.replace("has given us eternal", "has"));
    await expect(page.getByTestId("result-Verse").locator("mark")).toHaveText(["given us eternal"]);
    await expect(page.locator(".result__expected").last()).toHaveText(CORRECT_VERSE);
  });

  test("Edit answer returns to the typed text", async ({ page }) => {
    await answer(page, "Wrong Title", "Wrong verse text");
    await button(page, "Edit answer").click();
    await expect(page.locator(".feedback")).toHaveCount(0);
    await expect(titleField(page)).toHaveValue("Wrong Title");
    await expect(verseField(page)).toHaveValue("Wrong verse text");
  });

  test("quick mode grades on first letters", async ({ page }) => {
    await setOption(page, "Quick Mode");
    await answer(page, "aos", "atittghguelatliihshwhtshlhwdnhtsogdnhl");
    await expect(page.locator(".feedback")).toHaveText("Correct");

    await button(page, "Edit answer").click();
    await answer(page, "xos", "atittghguelatliihshwhtshlhwdnhtsogdnhl");
    await expect(page.locator(".feedback")).toHaveText("Not quite");
  });

  test("mistakes stay hidden while typing unless turned on", async ({ page }) => {
    await verseField(page).fill("And this is the testimny extraword");
    await expect(page.locator(".live-accuracy")).toHaveCount(0);
    await expect(page.locator(".word")).toHaveCount(0);

    await setOption(page, "Show mistakes as I type");
    await expect(page.locator(".live-accuracy")).toContainText("% match");
    await expect(page.locator(".word").nth(4)).toHaveClass(/word__typo/);
    await expect(page.locator(".word").nth(5)).toHaveClass(/word__extra/);
  });

  test("hints reveal words gradually and are counted", async ({ page }) => {
    await expect(page.locator(".hint-count")).toHaveText("Hints given: 0");
    await button(page, "Hint").click();
    await expect(page.locator(".hint-count")).toHaveText("Hints given: 1");
    // 36-word verse: one hint reveals 1-4 words.
    const words = (await page.locator(".hint-text").innerText()).trim().split(/\s+/);
    const revealed = words.filter((w) => w !== "___").length;
    expect(revealed).toBeGreaterThanOrEqual(1);
    expect(revealed).toBeLessThanOrEqual(4);

    const another = button(page, "Another hint");
    await another.click();
    await expect(page.locator(".hint-count")).toHaveText("Hints given: 2");
    while (await another.isEnabled()) await another.click();
    await expect(page.locator(".hint-text")).not.toContainText("_");
  });

  test("clear resets the answer, hints and result", async ({ page }) => {
    await button(page, "Hint").click();
    await answer(page, CORRECT_TITLE, CORRECT_VERSE);
    await button(page, "Clear").click();

    await expect(page.locator(".feedback")).toHaveCount(0);
    await expect(page.locator(".hint-text")).toHaveCount(0);
    await expect(page.locator(".hint-count")).toHaveText("Hints given: 0");
    await expect(titleField(page)).toHaveValue("");
    await expect(verseField(page)).toHaveValue("");
  });

  test("answers, hints and results survive moving between verses", async ({ page }) => {
    await titleField(page).fill("Draft title");
    await verseField(page).fill("Draft verse");
    await button(page, "Hint").click();
    await expect(button(page, "Previous verse")).toBeDisabled();
    await button(page, "Next verse").click();

    await expect(heading(page)).toHaveText("John 16:24 NIV84");
    await expect(titleField(page)).toHaveValue("");
    await expect(page.getByText("2 / 5")).toBeVisible();

    await button(page, `${REFERENCE}, draft`).click();
    await expect(titleField(page)).toHaveValue("Draft title");
    await expect(verseField(page)).toHaveValue("Draft verse");
    await expect(page.locator(".hint-count")).toHaveText("Hints given: 1");

    await button(page, "Check").click();
    await button(page, "Next verse").click();
    await button(page, `${REFERENCE}, not quite`).click();
    await expect(page.locator(".feedback")).toHaveText("Not quite");
  });

  test("arrow keys change verse, except while typing", async ({ page }) => {
    await verseField(page).fill("And this");
    await verseField(page).press("ArrowRight");
    await expect(heading(page)).toHaveText(`${REFERENCE} NIV84`);

    await verseField(page).press("Escape");
    await page.keyboard.press("ArrowRight");
    await expect(heading(page)).toHaveText("John 16:24 NIV84");
    await page.keyboard.press("ArrowLeft");
    await expect(heading(page)).toHaveText(`${REFERENCE} NIV84`);
  });

  test("the card grows with a long verse instead of scrolling inside", async ({ page }) => {
    const card = page.locator(".test-card");
    const before = (await card.boundingBox()).height;
    await verseField(page).fill(`${CORRECT_VERSE} `.repeat(6));
    expect((await card.boundingBox()).height).toBeGreaterThan(before);
    expect(await verseField(page).evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
    await expect(button(page, "Check")).toBeInViewport();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
    ).toBe(true);
  });
});

test("Clear and Check move above the on-screen keyboard", async ({ page }) => {
  await openTestMode(page, ["5 Assurances"]);
  await verseField(page).fill(`${CORRECT_VERSE} `.repeat(6));
  // Browsers under test have no real keyboard, so report a shorter visual viewport.
  const visible = await page.evaluate(() => {
    const height = window.innerHeight - 300;
    Object.defineProperty(window.visualViewport, "height", { configurable: true, get: () => height });
    window.visualViewport.dispatchEvent(new Event("resize"));
    return height;
  });
  await page.evaluate(() => window.scrollTo(0, 100));
  const box = await button(page, "Check").boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(visible);

  await page.evaluate(() => {
    delete window.visualViewport.height;
    window.visualViewport.dispatchEvent(new Event("resize"));
  });
  const after = await button(page, "Check").boundingBox();
  expect(after.y + after.height).toBeGreaterThan(visible);
});

test("the line being typed stays above Clear and Check", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 420 });
  await openTestMode(page, ["5 Assurances"]);
  await verseField(page).focus();
  await page.keyboard.type(`${CORRECT_VERSE} `.repeat(3));
  // The page scrolls smoothly, so wait for it to settle.
  await expect
    .poll(async () => {
      const field = await verseField(page).boundingBox();
      const check = await button(page, "Check").boundingBox();
      return check.y - (field.y + field.height);
    })
    .toBeGreaterThanOrEqual(0);
});

test("large packs use a menu to jump between verses", async ({ page }) => {
  await openTestMode(page, ["Prayer"]);
  const menu = page.getByLabel("Go to verse");
  await menu.selectOption({ index: 9 });
  await expect(page.getByText(/^10 \/ \d+$/)).toBeVisible();
  await expect(menu.locator("option").nth(9)).toContainText(
    (await heading(page).innerText()).replace(/\s*NIV84$/, "")
  );
});
