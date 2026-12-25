import groups from "./packs.json";
import verses from "./memoryVerses.json";

it("lists every pack in the verse data exactly once, so none is unreachable", () => {
  const listed = groups.flatMap((g) => g.packs).sort();
  expect(listed).toEqual([...new Set(verses.map((v) => v.memory_pack))].sort());
});
