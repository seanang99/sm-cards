// Runs before `npm run build`. Writes public/verses/ with the app's verses in
// the API.Bible versions below. Without API_BIBLE_KEY it does nothing, and the
// app offers NIV 1984 only.
//
// To save API calls, the copy on the live site is reused until it is due for a
// refresh. API.Bible requires stored text to be refreshed every 30 days.
const fs = require("fs");
const path = require("path");

const DAY = 24 * 60 * 60 * 1000;
// Just under the 26 days at which netlify/functions/refresh-verses.mjs rebuilds.
const REFRESH_AFTER = 25 * DAY;
const MAX_AGE = 30 * DAY;
const PARALLEL_CALLS = 5;

const VERSIONS = [
  // API.Bible documents this id for the NIV; its abbreviation there may differ.
  {
    id: "NIV11",
    abbreviation: "NIV",
    bibleId: "78a9f6124f344018-01",
    name: "New International Version (2011)",
  },
  { id: "NLT", abbreviation: "NLT", name: "New Living Translation" },
];

const BOOK_IDS = {
  Genesis: "GEN", Exodus: "EXO", Leviticus: "LEV", Numbers: "NUM", Deuteronomy: "DEU",
  Joshua: "JOS", Judges: "JDG", Ruth: "RUT", "1 Samuel": "1SA", "2 Samuel": "2SA",
  "1 Kings": "1KI", "2 Kings": "2KI", "1 Chronicles": "1CH", "2 Chronicles": "2CH",
  Ezra: "EZR", Nehemiah: "NEH", Esther: "EST", Job: "JOB", Psalm: "PSA", Proverbs: "PRO",
  Ecclesiastes: "ECC", "Song of Songs": "SNG", Isaiah: "ISA", Jeremiah: "JER",
  Lamentations: "LAM", Ezekiel: "EZK", Daniel: "DAN", Hosea: "HOS", Joel: "JOL", Amos: "AMO",
  Obadiah: "OBA", Jonah: "JON", Micah: "MIC", Nahum: "NAM", Habakkuk: "HAB", Zephaniah: "ZEP",
  Haggai: "HAG", Zechariah: "ZEC", Malachi: "MAL", Matthew: "MAT", Mark: "MRK", Luke: "LUK",
  John: "JHN", Acts: "ACT", Romans: "ROM", "1 Corinthians": "1CO", "2 Corinthians": "2CO",
  Galatians: "GAL", Ephesians: "EPH", Philippians: "PHP", Colossians: "COL",
  "1 Thessalonians": "1TH", "2 Thessalonians": "2TH", "1 Timothy": "1TI", "2 Timothy": "2TI",
  Titus: "TIT", Philemon: "PHM", Hebrews: "HEB", James: "JAS", "1 Peter": "1PE",
  "2 Peter": "2PE", "1 John": "1JN", "2 John": "2JN", "3 John": "3JN", Jude: "JUD",
  Revelation: "REV",
};

// Passages whose NIV 1984 text skips verses with "...": fetch only the verses it has.
const SHORTENED = { "Acts 2:42-47": "Acts 2:42,47" };

// "Psalm 119:9,11" needs two lookups. Half verses such as "9a" become the whole
// verse, because API.Bible does not allow its text to be cut.
const toPaths = (reference) => {
  const [, book, chapter, verses] = /^(.+) (\d+):(.+)$/.exec(SHORTENED[reference] || reference) || [];
  if (!BOOK_IDS[book]) {
    throw new Error(`Unknown reference "${reference}"`);
  }
  return verses.split(",").map((part) => {
    const [from, to] = part.match(/\d+/g).map((n) => `${BOOK_IDS[book]}.${chapter}.${n}`);
    return to ? `passages/${from}-${to}` : `verses/${from}`;
  });
};

// Psalms can come with a chapter label ("Psalm 42") or a closing musical direction
// ("Interlude"), which are not words to memorise.
const withoutLabels = (entry) => ({
  ...entry,
  text: entry.text.replace(/^Psalm \d+ | Interlude$/g, ""),
});

const callApi = async (apiPath, key, retry = true) => {
  const res = await fetch(`https://rest.api.bible/v1/${apiPath}`, { headers: { "api-key": key } });
  if (res.ok) {
    return res.json();
  }
  if (retry && (res.status === 429 || res.status >= 500)) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return callApi(apiPath, key, false);
  }
  throw new Error(`API.Bible answered ${res.status} for ${apiPath}`);
};

const TEXT_ONLY =
  "content-type=text&include-notes=false&include-titles=false&include-chapter-numbers=false&include-verse-numbers=false";

const fetchReference = async (reference, bibleId, key) => {
  const parts = [];
  for (const apiPath of toPaths(reference)) {
    const { data, meta } = await callApi(`bibles/${bibleId}/${apiPath}?${TEXT_ONLY}`, key);
    const text = data.content.replace(/\s+/g, " ").trim();
    if (!text) {
      throw new Error(`No text for ${reference}`);
    }
    parts.push({ text, token: meta.fumsToken, copyright: data.copyright });
  }
  return {
    copyright: parts[0].copyright.trim(),
    entry: {
      text: parts.map((p) => p.text).join(SHORTENED[reference] ? " ..." : " "),
      fumsTokens: parts.map((p) => p.token),
    },
  };
};

const getJson = async (url) => {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
};

// The newest copy among the live site and this pull request's earlier preview.
const findStoredCopy = async (id, siteUrls) => {
  const copies = await Promise.all(
    siteUrls.map(async (url) => {
      const info = ((await getJson(`${url}/verses/index.json`)) || []).find((v) => v.id === id);
      const verses = info && (await getJson(`${url}/verses/${id}.json`));
      return verses ? { info, verses } : null;
    })
  );
  return copies
    .filter(Boolean)
    .sort((a, b) => Date.parse(b.info.fetchedAt) - Date.parse(a.info.fetchedAt))[0];
};

const buildVersion = async (version, references, { siteUrls, key, getBibles, now, log }) => {
  const stored = await findStoredCopy(version.id, siteUrls);
  const age = stored ? now - Date.parse(stored.info.fetchedAt) : Infinity;
  const isFresh = age < REFRESH_AFTER;
  // One token per lookup: a different count means the way it is looked up has changed.
  const kept = Object.fromEntries(
    references
      .filter((r) => isFresh && stored.verses[r]?.fumsTokens.length === toPaths(r).length)
      .map((r) => [r, stored.verses[r]])
  );
  const wanted = references.filter((r) => !kept[r]);

  try {
    const verses = Object.fromEntries(
      references.filter((r) => kept[r]).map((r) => [r, withoutLabels(kept[r])])
    );
    let copyright = stored?.info.copyright;
    if (wanted.length) {
      const bible = (await getBibles()).find(
        (b) => b.id === version.bibleId || b.abbreviation === version.abbreviation
      );
      if (!bible) {
        throw new Error("not available on this API.Bible account");
      }
      for (let i = 0; i < wanted.length; i += PARALLEL_CALLS) {
        const batch = wanted.slice(i, i + PARALLEL_CALLS);
        const results = await Promise.all(batch.map((r) => fetchReference(r, bible.id, key)));
        results.forEach((result, j) => {
          verses[batch[j]] = withoutLabels(result.entry);
          copyright = result.copyright;
        });
      }
    }
    log(`${version.id}: ${wanted.length} fetched, ${references.length - wanted.length} reused`);
    const fetchedAt = isFresh ? stored.info.fetchedAt : new Date(now).toISOString();
    return { info: { id: version.id, name: version.name, copyright, fetchedAt }, verses };
  } catch (error) {
    const canReuse = age < MAX_AGE && references.every((r) => stored.verses[r]);
    log(`${version.id}: ${error.message}. ${canReuse ? "Reusing the stored copy" : "Left out"}`);
    return canReuse ? stored : null;
  }
};

const buildVersions = async ({ references, siteUrls, key, now = Date.now(), log = console.log }) => {
  let bibles;
  const getBibles = () => {
    bibles = bibles || callApi("bibles?language=eng", key).then(({ data }) => {
      log(`API.Bible versions on this account: ${data.map((b) => b.abbreviation).join(", ")}`);
      return data;
    });
    return bibles;
  };
  const built = [];
  for (const version of VERSIONS) {
    built.push(await buildVersion(version, references, { siteUrls, key, getBibles, now, log }));
  }
  return built.filter(Boolean);
};

const main = async () => {
  const key = process.env.API_BIBLE_KEY;
  const outDir = path.join(__dirname, "../public/verses");
  fs.rmSync(outDir, { recursive: true, force: true });
  if (!key) {
    console.log("API_BIBLE_KEY is not set: building with NIV 1984 only");
    return;
  }
  const allVerses = require("../src/resources/memoryVerses.json");
  const built = await buildVersions({
    references: [...new Set(allVerses.map((v) => v.reference))],
    siteUrls: [process.env.URL, process.env.DEPLOY_PRIME_URL].filter(Boolean),
    key,
  });
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.json"), JSON.stringify(built.map((b) => b.info)));
  built.forEach((b) =>
    fs.writeFileSync(path.join(outDir, `${b.info.id}.json`), JSON.stringify(b.verses))
  );
};

if (require.main === module) {
  main();
}

module.exports = { toPaths, buildVersions };
