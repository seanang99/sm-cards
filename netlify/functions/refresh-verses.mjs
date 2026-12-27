// Rebuilds the site twice a month, so the stored Bible text never passes the
// 30 days API.Bible allows. See scripts/fetchVerses.js.
const refreshVerses = async () => {
  if (!process.env.BUILD_HOOK_URL) {
    console.log("BUILD_HOOK_URL is not set: nothing to refresh");
    return;
  }
  const res = await fetch(process.env.BUILD_HOOK_URL, { method: "POST" });
  console.log(`Build hook answered ${res.status}`);
};

export default refreshVerses;

export const config = { schedule: "0 3 1,15 * *" };
