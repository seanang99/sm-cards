import { buildVersions, toPaths } from "../../scripts/fetchVerses";
import allVerses from "./memoryVerses.json";

const NOW = Date.parse("2027-01-15T03:00:00Z");
const daysAgo = (n) => new Date(NOW - n * 24 * 60 * 60 * 1000).toISOString();
const SITE = "https://site.example";
const references = ["John 1:1", "John 1:2-3"];

const reply = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

// A stored copy on the live site, plus an API that answers with placeholder text.
const mockFetch = ({ stored, apiStatus = 200, abbreviations = ["NIV", "NLT"] }) => {
  global.fetch = jest.fn(async (url) => {
    if (url.startsWith(SITE)) {
      if (!stored) return reply(null, 404);
      return reply(
        url.endsWith("index.json")
          ? ["NIV11", "NLT"].map((id) => ({ id, copyright: "©", fetchedAt: stored.fetchedAt }))
          : Object.fromEntries(stored.references.map((r) => [r, { text: "old", fumsTokens: ["o"] }]))
      );
    }
    if (url.includes("bibles?")) {
      return reply({ data: abbreviations.map((a) => ({ id: `${a}-id`, abbreviation: a })) });
    }
    return reply(
      { data: { content: "  new\n text ", copyright: "© Owner" }, meta: { fumsToken: "n" } },
      apiStatus
    );
  });
};
const verseCalls = () =>
  global.fetch.mock.calls.filter(([url]) => /\/(verses|passages)\/\w+\.\d/.test(url)).length;
const build = (refs = references) =>
  buildVersions({ references: refs, siteUrls: [SITE], key: "k", now: NOW, log: () => {} });

afterEach(() => delete global.fetch);

test("every reference in the app can be looked up", () => {
  allVerses.forEach((v) => {
    toPaths(v.reference).forEach((p) =>
      expect(p).toMatch(/^(verses\/\w{3}\.\d+\.\d+|passages\/(\w{3}\.\d+)\.\d+-\2\.\d+)$/)
    );
  });
  expect(toPaths("Psalm 143:8, 10")).toEqual(["verses/PSA.143.8", "verses/PSA.143.10"]);
  expect(toPaths("Hebrews 11:36-38a")).toEqual(["passages/HEB.11.36-HEB.11.38"]);
  expect(toPaths("Acts 2:42-47")).toEqual(["verses/ACT.2.42", "verses/ACT.2.47"]);
  expect(() => toPaths("Nowhere 1:1")).toThrow("Unknown reference");
});

test("fetches everything when nothing is stored", async () => {
  mockFetch({});
  const [niv] = await build();
  expect(verseCalls()).toBe(4);
  expect(niv.info).toMatchObject({ id: "NIV11", copyright: "© Owner", fetchedAt: daysAgo(0) });
  expect(niv.verses["John 1:1"]).toEqual({ text: "new text", fumsTokens: ["n"] });
});

test("reuses a recent copy without calling the API", async () => {
  mockFetch({ stored: { fetchedAt: daysAgo(24), references } });
  const built = await build();
  expect(global.fetch.mock.calls.every(([url]) => url.startsWith(SITE))).toBe(true);
  expect(built.map((b) => b.info.fetchedAt)).toEqual([daysAgo(24), daysAgo(24)]);
});

test("fetches only new verses, and keeps the older date", async () => {
  mockFetch({ stored: { fetchedAt: daysAgo(5), references: ["John 1:1"] } });
  const [niv] = await build();
  expect(verseCalls()).toBe(2);
  expect(niv.verses["John 1:1"].text).toBe("old");
  expect(niv.verses["John 1:2-3"].text).toBe("new text");
  expect(niv.info.fetchedAt).toBe(daysAgo(5));
});

test("refreshes a copy that is 26 days old", async () => {
  mockFetch({ stored: { fetchedAt: daysAgo(26), references } });
  const [niv] = await build();
  expect(niv.verses["John 1:1"].text).toBe("new text");
  expect(niv.info.fetchedAt).toBe(daysAgo(0));
});

test("if the API fails, keeps the stored copy for up to 30 days", async () => {
  mockFetch({ stored: { fetchedAt: daysAgo(28), references }, apiStatus: 403 });
  expect((await build()).map((b) => b.info.id)).toEqual(["NIV11", "NLT"]);
  mockFetch({ stored: { fetchedAt: daysAgo(31), references }, apiStatus: 403 });
  expect(await build()).toEqual([]);
});

test("finds the NIV by its id when its abbreviation differs", async () => {
  mockFetch({ abbreviations: ["NLT"] });
  const answer = global.fetch;
  global.fetch = jest.fn(async (url) =>
    url.includes("bibles?")
      ? reply({ data: [{ id: "78a9f6124f344018-01", abbreviation: "NIV-X" }] })
      : answer(url)
  );
  expect((await build()).map((b) => b.info.id)).toEqual(["NIV11"]);
});

test("removes psalm labels and closing directions, stored or new", async () => {
  mockFetch({ stored: { fetchedAt: daysAgo(1), references: ["Psalm 1:1"] } });
  const answer = global.fetch;
  global.fetch = jest.fn(async (url) => {
    const res = await answer(url);
    const body = await res.json();
    return reply(JSON.parse(JSON.stringify(body).replace(/old| {2}new\\n text /g, "Psalm 1 Placeholder Interlude")));
  });
  const [niv] = await build(["Psalm 1:1", "Psalm 42:1"]);
  expect(niv.verses["Psalm 1:1"].text).toBe("Placeholder");
  expect(niv.verses["Psalm 42:1"].text).toBe("Placeholder");
});

test("shortens Acts 2:42-47, replacing a stored full passage", async () => {
  mockFetch({ stored: { fetchedAt: daysAgo(1), references: ["Acts 2:42-47"] } });
  const [niv] = await build(["Acts 2:42-47"]);
  expect(niv.verses["Acts 2:42-47"]).toEqual({ text: "new text ...new text", fumsTokens: ["n", "n"] });
});

test("leaves out a version the account does not have", async () => {
  mockFetch({ abbreviations: ["NLT"] });
  expect((await build()).map((b) => b.info.id)).toEqual(["NLT"]);
});
