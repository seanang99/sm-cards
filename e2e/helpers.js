const packCheckbox = (page, name) =>
  page.getByRole("dialog").getByRole("checkbox", { name: new RegExp(`^${name} \\d`) });

const openSelector = async (page) => {
  await page.locator(".pack-selector-btn").click();
  const more = page.getByRole("button", { name: /^Show more packs/ });
  if (await more.isVisible()) await more.click();
};

/**
 * Replaces the current selection with the given packs. Assumes the pack
 * selector is currently closed.
 */
async function selectPacks(page, packNames) {
  await openSelector(page);
  await page.getByRole("button", { name: "Clear all" }).click();
  for (const name of packNames) {
    await packCheckbox(page, name).check();
  }
  await page.getByRole("button", { name: /^Show \d+ verse/ }).click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
}

module.exports = { selectPacks, openSelector, packCheckbox };
