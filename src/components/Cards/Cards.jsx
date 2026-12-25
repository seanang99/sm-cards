import React from "react";

import "./style.scss";

/**
 * Renders a verse card for study mode
 * @params {title, subtitle, content, packDescription} props
 * @returns Card component
 */
const Cards = ({ title, subtitle, content, packDescription }) => (
  <article className="study-card">
    <h2>{subtitle}</h2>
    <h3>{title}</h3>
    <p className="study-card__verse">{content}</p>
    <p className="study-card__pack">{packDescription}</p>
  </article>
);

export default Cards;
