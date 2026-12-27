// Checks once a day whether the stored Bible text is due for a refresh, and if
// so rebuilds the site. API.Bible allows 30 days, so 26 leaves time to retry.
// See scripts/fetchVerses.js.
const REBUILD_AFTER = 26 * 24 * 60 * 60 * 1000;

const refreshVerses = async () => {
  const { BUILD_HOOK_URL, URL } = process.env;
  if (!BUILD_HOOK_URL) {
    console.log("BUILD_HOOK_URL is not set: cannot refresh");
    return;
  }
  const res = await fetch(`${URL}/verses/index.json`);
  const versions = res.ok ? await res.json() : [];
  if (!versions.some((v) => Date.now() - Date.parse(v.fetchedAt) > REBUILD_AFTER)) {
    console.log(versions.length ? "Not due yet" : "No stored versions");
    return;
  }
  const hook = await fetch(BUILD_HOOK_URL, { method: "POST" });
  console.log(`Refresh due: build hook answered ${hook.status}`);
};

export default refreshVerses;

export const config = { schedule: "@daily" };
