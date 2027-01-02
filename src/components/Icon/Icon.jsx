import React from "react";

import "./style.scss";

const PATHS = {
  "chevron-left": "m15 18-6-6 6-6",
  "chevron-right": "m9 18 6-6-6-6",
  "chevron-down": "m6 9 6 6 6-6",
  "arrow-up": "m5 12 7-7 7 7M12 19V5",
};

/**
 * Renders a decorative line icon in the text colour. The control around it
 * needs its own label.
 * @params {name} props - a key of PATHS
 * @returns Icon component
 */
const Icon = ({ name }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={PATHS[name]} />
  </svg>
);

export default Icon;
