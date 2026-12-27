// API.Bible requires web apps to report which of its verses are shown (FUMS).
// The script is only loaded once such a verse is shown, so NIV 1984 readers are
// never counted.
export const trackViews = (fumsTokens) => {
  if (!window.fums) {
    window.fumsData = [];
    window.fums = (...args) => window.fumsData.push(args);
    const script = document.createElement("script");
    script.src = "https://pkg.api.bible/fumsV3.min.js";
    script.async = true;
    document.body.appendChild(script);
  }
  window.fums("trackView", fumsTokens);
};
