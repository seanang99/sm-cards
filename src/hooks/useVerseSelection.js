import { useMemo, useState } from "react";
import allVerses from "../resources/memoryVerses.json";
import { readStored, writeStored } from "../utils/storage";

const STORAGE_KEY = "selectedVerseIds";
const DEFAULT_PACK = "5 Assurances";

const loadSelection = () => {
  const stored = readStored(STORAGE_KEY);
  const valid = Array.isArray(stored)
    ? allVerses.map((v) => v.id).filter((id) => stored.includes(id))
    : [];
  return valid.length
    ? valid
    : allVerses.filter((v) => v.memory_pack === DEFAULT_PACK).map((v) => v.id);
};

/**
 * The verses being studied, remembered on this device. First-time visitors
 * start with the default pack.
 */
const useVerseSelection = () => {
  const [selectedIds, setSelectedIds] = useState(loadSelection);

  const verses = useMemo(
    () => allVerses.filter((v) => selectedIds.includes(v.id)),
    [selectedIds]
  );

  const selectVerses = (ids) => {
    setSelectedIds(ids);
    writeStored(STORAGE_KEY, ids);
  };

  return { verses, selectedIds, selectVerses };
};

export default useVerseSelection;
