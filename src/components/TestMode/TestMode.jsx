import React, { useEffect, useState } from "react";
import { Dropdown, Form } from "react-bootstrap";
import { alignText } from "../../utils/checkSM";
import useKeyboardInset from "../../hooks/useKeyboardInset";
import Icon from "../Icon";
import TestCard from "./TestCard";

import "./style.scss";

const EMPTY_ANSWER = { title: "", verse: "", hints: [], hintCount: 0, checked: false };

// More dots than this do not fit across a phone, so a menu is used instead.
const MAX_DOTS = 8;

const STATUS_LABELS = {
  new: "not started",
  draft: "draft",
  correct: "correct",
  wrong: "not quite",
};

const getStatus = (verse, answer, quickMode) => {
  if (!answer) {
    return "new";
  }
  if (answer.checked) {
    return alignText(verse.title, answer.title, quickMode).correct &&
      alignText(verse.verse, answer.verse, quickMode).correct
      ? "correct"
      : "wrong";
  }
  return answer.title || answer.verse ? "draft" : "new";
};

/**
 * Test mode: one verse at a time, with navigation and test options.
 * @params {verses, index, onIndexChange, answers, onAnswersChange} props
 */
const TestMode = ({ verses, index, onIndexChange, answers, onAnswersChange }) => {
  const [quickMode, setQuickMode] = useState(false);
  const [liveFeedback, setLiveFeedback] = useState(false);

  const verse = verses[index];

  const updateAnswer = (changes) =>
    onAnswersChange((all) => ({
      ...all,
      [verse.id]: { ...(all[verse.id] || EMPTY_ANSWER), ...changes },
    }));

  const goTo = (i) => {
    onIndexChange(i);
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) {
        return;
      }
      // Arrows belong to the cursor while typing, and to the pack selector while it is open.
      if (e.target.closest("textarea, select, .modal, input:not([type=checkbox])")) {
        return;
      }
      if (e.key === "ArrowLeft" && index > 0) {
        goTo(index - 1);
      } else if (e.key === "ArrowRight" && index < verses.length - 1) {
        goTo(index + 1);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  });

  useKeyboardInset();

  const statusOf = (v) => getStatus(v, answers[v.id], quickMode);

  return (
    <section className="test-mode" aria-label="Test mode">
      <div className="test-mode__meta">
        <span>
          {index + 1} / {verses.length}
        </span>
        <Dropdown align="end" autoClose="outside">
          <Dropdown.Toggle as="button" type="button" className="test-mode__options">
            Test options <Icon name="chevron-down" />
          </Dropdown.Toggle>
          <Dropdown.Menu className="test-mode__menu">
            <Form.Check
              type="switch"
              id="quick-mode-switch"
              label="Quick Mode (first letters only)"
              checked={quickMode}
              onChange={() => setQuickMode(!quickMode)}
            />
            <Form.Check
              type="switch"
              id="live-feedback-switch"
              label="Show mistakes as I type"
              checked={liveFeedback}
              onChange={() => setLiveFeedback(!liveFeedback)}
            />
          </Dropdown.Menu>
        </Dropdown>
      </div>

      <TestCard
        key={verse.id}
        verse={verse}
        answer={answers[verse.id] || EMPTY_ANSWER}
        onChange={updateAnswer}
        onClear={() => updateAnswer(EMPTY_ANSWER)}
        quickMode={quickMode}
        liveFeedback={liveFeedback}
      />

      <nav className="test-nav" aria-label="Verses">
        <button
          type="button"
          className="test-btn test-nav__arrow"
          aria-label="Previous verse"
          disabled={index === 0}
          onClick={() => goTo(index - 1)}
        >
          <Icon name="chevron-left" />
        </button>
        {verses.length <= MAX_DOTS ? (
          <div className="test-nav__dots">
            {verses.map((v, i) => {
              const label = `${v.reference}, ${STATUS_LABELS[statusOf(v)]}`;
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`test-dot test-dot--${statusOf(v)}`}
                  aria-label={label}
                  title={label}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => goTo(i)}
                />
              );
            })}
          </div>
        ) : (
          <select
            className="test-nav__select"
            aria-label="Go to verse"
            value={index}
            onChange={(e) => goTo(Number(e.target.value))}
          >
            {verses.map((v, i) => (
              <option key={v.id} value={i}>
                {i + 1}. {v.reference} ({STATUS_LABELS[statusOf(v)]})
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          className="test-btn test-nav__arrow"
          aria-label="Next verse"
          disabled={index === verses.length - 1}
          onClick={() => goTo(index + 1)}
        >
          <Icon name="chevron-right" />
        </button>
      </nav>
    </section>
  );
};

export default TestMode;
