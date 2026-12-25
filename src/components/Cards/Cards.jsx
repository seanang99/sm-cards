import React from "react";
import { Card } from "react-bootstrap";

import "./style.scss";

/**
 * Renders a verse card for study mode
 * @params {title, subtitle, content, packDescription} props
 * @returns Card component
 */
const Cards = ({ title, subtitle, content, packDescription }) => (
  <Card>
    <Card.Header>{title}</Card.Header>
    <Card.Body>
      <div className="card__body">
        <div className="card___content">
          <p className="card__subtitle">{subtitle}</p>
          <p>{content}</p>
        </div>
        <div className="card__footer">
          <p>{packDescription}</p>
        </div>
      </div>
    </Card.Body>
  </Card>
);

export default Cards;
