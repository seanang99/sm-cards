import { useCallback, useEffect, useState } from "react";
import { readStored, writeStored } from "../utils/storage";

const STORAGE_KEY = "bibleVersion";
// Always available: its text is in memoryVerses.json.
const NIV84 = { id: "NIV84", name: "New International Version (1984)" };
// API.Bible does not allow showing text stored for longer than this.
const MAX_AGE = 30 * 24 * 60 * 60 * 1000;

// A request can stall without ever failing, so give up and try once more. The
// second wait is longer, for slow connections.
const TIMEOUTS = [5000, 20000];

const getJson = async (file, attempt = 0) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUTS[attempt]);
  try {
    const res = await fetch(`${process.env.PUBLIC_URL}/verses/${file}`, {
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`${file}: ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    if (attempt + 1 < TIMEOUTS.length) {
      return getJson(file, attempt + 1);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * The Bible version in use, remembered on this device. The other versions are
 * files made by scripts/fetchVerses.js; if one cannot be loaded, NIV 1984 is used.
 */
const useBibleVersion = () => {
  const [chosenId, setChosenId] = useState(() => readStored(STORAGE_KEY) || NIV84.id);
  // undefined while loading
  const [others, setOthers] = useState();
  // Verses by version id: undefined while loading, null if loading failed
  const [texts, setTexts] = useState({});

  useEffect(() => {
    getJson("index.json")
      .then((list) => setOthers(list.filter((v) => Date.now() - Date.parse(v.fetchedAt) < MAX_AGE)))
      .catch(() => setOthers([]));
  }, []);

  const chosen = others?.find((v) => v.id === chosenId);
  const needsLoading = Boolean(chosen) && texts[chosenId] === undefined;

  useEffect(() => {
    if (needsLoading) {
      getJson(`${chosenId}.json`)
        .catch(() => null)
        .then((verses) => setTexts((all) => ({ ...all, [chosenId]: verses })));
    }
  }, [needsLoading, chosenId]);

  const isDefault = chosenId === NIV84.id;
  const loading = !isDefault && (others === undefined || needsLoading);
  const text = isDefault ? null : texts[chosenId];
  const failed = !isDefault && !loading && !text;

  const chooseVersion = (id) => {
    setChosenId(id);
    writeStored(STORAGE_KEY, id);
    // Try again if it failed before.
    setTexts((all) => (all[id] === null ? { ...all, [id]: undefined } : all));
  };

  // These versions hold whole verses, so "16:9a" is shown as "16:9".
  const toVersion = useCallback(
    (verse) =>
      text
        ? {
            ...verse,
            version: chosenId,
            reference: verse.reference.replace(/(\d)[ab]\b/g, "$1"),
            verse: text[verse.reference].text,
            fumsTokens: text[verse.reference].fumsTokens,
          }
        : // A few verses in memoryVerses.json are marked as another version.
          { version: NIV84.id, ...verse },
    [text, chosenId]
  );

  return {
    versions: [NIV84, ...(others || [])],
    version: chosen && !failed ? chosen : NIV84,
    loading,
    failedId: failed ? chosenId : null,
    chooseVersion,
    toVersion,
  };
};

export default useBibleVersion;
