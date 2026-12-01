const { test, expect } = require("@playwright/test");
const { selectPacks } = require("./helpers");

// "Assurance of Salvation" from the "5 Assurances" pack (src/resources/memoryVerses.json)
const REFERENCE = "1 John 5:11-12";
const CORRECT_TITLE = "Assurance of Salvation";
const CORRECT_VERSE =
  "And this is the testimony: God has given us eternal life, and this life is in his Son. He who has the Son has life; he who does not have the Son of God does not have life.";

function getCard(page) {
  return page.locator(".card").filter({ hasText: REFERENCE });
}

test.describe("Test mode verse validation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await selectPacks(page, ["5 Assurances"]);
    await page.getByLabel("Test Mode").check();
  });

  test("submitting with blank fields shows validation errors", async ({ page }) => {
    const card = getCard(page);
    await card.getByRole("button", { name: "Check" }).click();

    await expect(card.getByText("Title cannot be blank")).toBeVisible();
    await expect(card.getByText("Verse cannot be blank")).toBeVisible();
  });

  test("correct title and verse shows positive feedback", async ({ page }) => {
    const card = getCard(page);
    await card.locator('input[type="text"]').fill(CORRECT_TITLE);
    await card.locator("textarea").fill(CORRECT_VERSE);
    await card.getByRole("button", { name: "Check" }).click();

    await expect(card.locator(".feedback")).toHaveText(
      "Correct Answer! Well done!"
    );
  });

  test("incorrect title and verse shows the correction", async ({ page }) => {
    const card = getCard(page);
    await card.locator('input[type="text"]').fill("Wrong Title");
    await card.locator("textarea").fill("Wrong verse text");
    await card.getByRole("button", { name: "Check" }).click();

    await expect(card.locator(".feedback")).toHaveText(
      "Incorrect Title and Verse!"
    );
    await expect(card.getByText(CORRECT_TITLE, { exact: true })).toBeVisible();
    await expect(card.getByText(CORRECT_VERSE, { exact: true })).toBeVisible();
  });

  test("quick mode accepts a misspelled verse when first letters match", async ({ page }) => {
    const card = getCard(page);
    await page.getByLabel("Quick Mode").check();

    const quickTitle = "Assurance of Salvation"; // left exact; only the verse is garbled below
    const quickVerse =
      "Ad tis is t tmny: G hs gvn u etrnl lf, ad tis lf is i hs S. H wh hs t S hs lf; h wh ds nt hv t S o G ds nt hv lf.";

    await card.locator('input[type="text"]').fill(quickTitle);
    await card.locator("textarea").fill(quickVerse);
    await card.getByRole("button", { name: "Check" }).click();

    await expect(card.locator(".feedback")).toHaveText(
      "Correct Answer! Well done!"
    );
  });

  test("quick mode accepts title initials and rejects a wrong title initial", async ({ page }) => {
    const card = getCard(page);
    await page.getByLabel("Quick Mode").check();

    await card.locator("textarea").fill("atittghguelatliihshwhtshlhwdnhtsogdnhl");
    await card.locator('input[type="text"]').fill("aos");
    await card.getByRole("button", { name: "Check" }).click();
    await expect(card.locator(".feedback")).toHaveText("Correct Answer! Well done!");

    await card.locator('input[type="text"]').fill("xos");
    await card.getByRole("button", { name: "Check" }).click();
    await expect(card.locator(".feedback")).not.toHaveText("Correct Answer! Well done!");
  });

  test("typing live-marks a typo as a tolerated match and an extra word as wrong", async ({ page }) => {
    const card = getCard(page);
    const textarea = card.locator("textarea");

    // "testimny" is a one-character deletion from "testimony" - within the
    // typo tolerance for a word this long, so it should show as a typo, not
    // as fully wrong.
    await textarea.fill("And this is the testimny");
    await expect(card.locator(".word-feedback .word")).toHaveCount(5);
    await expect(card.locator(".word-feedback .word").nth(4)).toHaveClass(
      /word__typo/
    );

    // Appending a word the verse doesn't contain should mark it as extra.
    await textarea.fill("And this is the testimony extraword");
    await expect(card.locator(".word-feedback .word")).toHaveCount(6);
    await expect(card.locator(".word-feedback .word").nth(5)).toHaveClass(
      /word__extra/
    );
  });

  test("verse match % updates live while typing", async ({ page }) => {
    const card = getCard(page);
    const textarea = card.locator("textarea");

    await textarea.fill("And this is the testimony God has given us eternal life and this life is in his Son He who has the Son has life he who does not have the Son of God does not have life");
    await expect(card.locator(".live-accuracy")).toHaveText("100% verse match");

    await textarea.fill("And this is the testimony");
    await expect(card.locator(".live-accuracy")).not.toHaveText("100% verse match");
    // Correct answer stays hidden until Check is clicked.
    await expect(card.locator(".correction-verse")).toHaveCount(0);
  });

  test("hint button reveals verse words gradually, up to the full verse", async ({ page }) => {
    const card = getCard(page);
    const hint = card.getByRole("button", { name: "Hint" });
    await expect(card.locator(".hint-text")).toHaveCount(0);

    await hint.click();
    await expect(card.locator(".hint-text")).toHaveCount(2);
    await expect(card.locator(".hint-text").first()).toHaveText("Title hint: ___ ___ ___");
    // 33-word verse: first click reveals 1-4 words (random positions), never the whole verse.
    const verseHint = (await card.locator(".hint-text").last().innerText()).replace("Verse hint: ", "");
    const revealedCount = verseHint.split(" ").filter((w) => w !== "___").length;
    expect(revealedCount).toBeGreaterThanOrEqual(1);
    expect(revealedCount).toBeLessThanOrEqual(4);

    while (await hint.isEnabled()) await hint.click();
    await expect(card.locator(".hint-text").last()).not.toContainText("_");
  });

  test("quick mode hint reveals random full words with blanks, no title hint", async ({ page }) => {
    const card = getCard(page);
    await page.getByLabel("Quick Mode").check();
    const hint = card.getByRole("button", { name: "Hint" });

    await hint.click();
    await expect(card.locator(".hint-text")).toHaveCount(1);
    const words = (await card.locator(".hint-text").innerText()).replace("Verse hint: ", "").split(" ");
    const revealed = words.filter((w) => w !== "___").length;
    expect(revealed).toBeGreaterThanOrEqual(1);
    expect(revealed).toBeLessThanOrEqual(4);
    expect(words.length - revealed).toBeGreaterThan(0);
  });

  test("test mode shows one card at a time with Previous/Next", async ({ page }) => {
    await expect(page.locator(".card")).toHaveCount(1);
    await expect(page.getByText("1 / 5")).toBeVisible();
    await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();

    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.locator(".card")).toHaveCount(1);
    await expect(page.locator(".card").filter({ hasText: "John 16:24" })).toBeVisible();
    await expect(page.getByText("2 / 5")).toBeVisible();

    await page.getByRole("button", { name: "Previous" }).click();
    await expect(getCard(page)).toBeVisible();
  });

  test("clear resets the inputs and hides feedback", async ({ page }) => {
    const card = getCard(page);
    await card.locator('input[type="text"]').fill(CORRECT_TITLE);
    await card.locator("textarea").fill(CORRECT_VERSE);
    await card.getByRole("button", { name: "Check" }).click();
    await expect(card.locator(".feedback")).toBeVisible();
    await card.getByRole("button", { name: "Hint" }).click();
    await expect(card.locator(".hint-text")).toHaveCount(2);

    await card.getByRole("button", { name: "Clear" }).click();

    await expect(card.locator(".hint-text")).toHaveCount(0);

    await expect(card.locator(".feedback")).toHaveCount(0);
    await expect(card.locator('input[type="text"]')).toHaveValue("");
    await expect(card.locator("textarea")).toHaveValue("");
  });
});
