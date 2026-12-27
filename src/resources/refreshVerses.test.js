import refreshVerses from "../../netlify/functions/refresh-verses.mjs";

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000).toISOString();

beforeEach(() => {
  process.env.BUILD_HOOK_URL = "https://hook.example";
  process.env.URL = "https://site.example";
  jest.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  delete process.env.BUILD_HOOK_URL;
  delete process.env.URL;
  delete global.fetch;
  jest.restoreAllMocks();
});

const rebuildsWhen = async (response) => {
  global.fetch = jest.fn(async () => response);
  await refreshVerses();
  return global.fetch.mock.calls.some(([url]) => url === "https://hook.example");
};
const stored = (...ages) => ({
  ok: true,
  json: async () => ages.map((n) => ({ fetchedAt: daysAgo(n) })),
});

test("rebuilds only when a stored version is due", async () => {
  expect(await rebuildsWhen(stored(25, 25))).toBe(false);
  expect(await rebuildsWhen(stored(1, 27))).toBe(true);
  expect(await rebuildsWhen({ ok: false, status: 404 })).toBe(false);
});
