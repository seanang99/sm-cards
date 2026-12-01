import React, { useState, useEffect } from "react";
import { Button, Card, Form } from "react-bootstrap";
import {
  checkTitleAndVerse,
  checkTitleAndVerseQuick,
  tokenize,
  wordsMatch,
  findLongestCommonWordSequence,
  verseAccuracy,
  hintMaxStep,
} from "../../utils/checkSM";

import "./style.scss";

const LIVE_FEEDBACK_DEBOUNCE_MS = 250;

// Masks a word to its first letter, e.g. "testimony" -> "t________".
const maskWord = (word) => word[0] + "_".repeat(word.length - 1);
// Words whose index is in `revealed` shown in full, the rest masked.
// Quick mode masks with "___" since first letters are what the user types.
const buildHint = (str, revealed = [], mask = maskWord) =>
  tokenize(str).map((w, i) => (revealed.includes(i) ? w : mask(w))).join(" ");

/**
 * Renders card component with the customisable props
 * @params {title, subtitles, content, test, packDescription, quickMode} props
 * @returns Card component
 */
const Cards = (props) => {
  const { title, subtitle, content, test, packDescription, quickMode } = props;

  const [userTitle, setUserTitle] = useState("");
  const [userVerse, setUserVerse] = useState("");
  const [validateTitle, setValidateTitle] = useState(false);
  const [validateVerse, setValidateVerse] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState();
  // null = hint not requested; otherwise indices of revealed verse words.
  const [hintRevealed, setHintRevealed] = useState(null);
  const [wordStatuses, setWordStatuses] = useState([]);
  const [liveAccuracy, setLiveAccuracy] = useState(0);

  // Proper-mode-only live feedback: debounce the in-progress verse so we're
  // not re-running the alignment on every keystroke, then tag each typed
  // word as correct / a tolerated typo / extra (not part of the alignment).
  useEffect(() => {
    if (!test) {
      return;
    }

    const handle = setTimeout(() => {
      if (!userVerse.trim()) {
        setWordStatuses([]);
        setLiveAccuracy(0);
        return;
      }
      setLiveAccuracy(verseAccuracy(content, userVerse, quickMode));
      if (quickMode) {
        return;
      }
      const { userTokenStatuses } = findLongestCommonWordSequence(
        tokenize(content),
        tokenize(userVerse),
        wordsMatch
      );
      setWordStatuses(userTokenStatuses);
    }, LIVE_FEEDBACK_DEBOUNCE_MS);

    return () => clearTimeout(handle);
  }, [userVerse, content, test, quickMode]);

  const markTitleAndVerse = () => {
    const data = {
      title,
      verse: content,
      userTitle,
      userVerse,
    };
    const res = quickMode ? checkTitleAndVerseQuick(data) : checkTitleAndVerse(data);
    setIsCorrect(res);
  };

  const handleOnSubmit = () => {
    // Validate Title and Verse inputs
    setValidateTitle(!userTitle);
    setValidateVerse(!userVerse);

    if (userTitle && userVerse) {
      markTitleAndVerse();
      setSubmitted(true);
    }
  };

  const handleFeedback = (isCorrect, title, content) => {
    const { correctTitle, correctVerse, correct, titleAccuracy } = isCorrect;
    let feedback = "";

    if (!correctTitle && !correctVerse) {
      feedback = "Incorrect Title and Verse!";
    } else if (!correctTitle) {
      feedback = "Incorrect Title!";
    } else if (!correctVerse) {
      feedback = "Incorrect Verse!";
    } else {
      feedback = "Correct Answer! Well done!";
    }

    const divClassName = `feedback__${correct ? "correct" : "wrong"}`;

    return (
      <>
        <p className={`feedback ${divClassName}`}>{feedback}</p>
        {!correctTitle ? (
          <p className="feedback-accuracy">{titleAccuracy}% title match</p>
        ) : (
          <></>
        )}
        {!correctTitle ? (
          <div className={`correction-title ${divClassName}`}>{title}</div>
        ) : (
          <></>
        )}
        {!correctVerse ? (
          <div className={`correction-verse ${divClassName}`}>{content}</div>
        ) : (
          <></>
        )}
      </>
    );
  };

  const verseWordCount = tokenize(content).length;
  const handleHint = () => {
    const revealed = hintRevealed || [];
    const hidden = Array.from({ length: verseWordCount }, (_, i) => i).filter((i) => !revealed.includes(i));
    const step = 1 + Math.floor(Math.random() * hintMaxStep(verseWordCount));
    // Fisher-Yates-lite: shuffle the hidden indices, take `step` of them.
    hidden.sort(() => Math.random() - 0.5);
    setHintRevealed([...revealed, ...hidden.slice(0, step)]);
  };

  const handleClear = () => {
    // Clear title and verse input
    setUserTitle("");
    setUserVerse("");

    // Reset any warnings and hide correct answer
    setSubmitted(false);
    setHintRevealed(null);
    setWordStatuses([]);
    setLiveAccuracy(0);
  };

  return (
    <Card>
      {test ? (
        <>
          <Card.Header>{subtitle}</Card.Header>
          <Card.Body>
            <Form.Group controlId="Form.ControlTitle">
              <Form.Label>Title</Form.Label>
              <Form.Control
                className={`form-input ${validateTitle ? "form-input-invalid" : ""}`}
                type="text"
                value={userTitle}
                onChange={(e) => {
                  setValidateTitle(!e.target.value); //Validate if empty
                  setUserTitle(e.target.value);
                }}
              />
              <p className={`form-control-validator${validateTitle ? "" : "__hidden"}`}>
                Title cannot be blank
              </p>
            </Form.Group>

            <Button
              variant="outline-secondary"
              size="sm"
              onClick={handleHint}
              disabled={hintRevealed !== null && hintRevealed.length >= verseWordCount}
            >
              Hint
            </Button>
            {hintRevealed !== null ? (
              <>
                {!quickMode ? <p className="hint-text">Title hint: {buildHint(title)}</p> : <></>}
                <p className="hint-text">
                  Verse hint: {buildHint(content, hintRevealed, quickMode ? () => "___" : maskWord)}
                </p>
              </>
            ) : (
              <></>
            )}

            <Form.Group controlId="Form.ControlVerse">
              <Form.Label>Verse</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                className={`form-input ${validateVerse ? "form-input-invalid" : ""}`}
                value={userVerse}
                onChange={(e) => {
                  setValidateVerse(!e.target.value); //Validate if empty
                  setUserVerse(e.target.value);
                }}
              />
              <p
                className={`form-control-validator${validateVerse ? "" : "__hidden"
                  }`}
              >
                Verse cannot be blank
              </p>
              {userVerse.trim() ? (
                <p className="feedback-accuracy live-accuracy">{liveAccuracy}% verse match</p>
              ) : (
                <></>
              )}
              {!quickMode && userVerse.trim() ? (
                <div className="word-feedback">
                  {wordStatuses.map((status, idx) => {
                    const wordClass = !status.matched
                      ? "word__extra"
                      : status.exact
                        ? "word__correct"
                        : "word__typo";
                    return (
                      <span key={idx} className={`word ${wordClass}`}>
                        {status.word}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <></>
              )}
            </Form.Group>

            <Button
              className="form-button"
              variant="primary"
              value="Check"
              onClick={() => handleOnSubmit()}
            >Check</Button>
            <Button
              className="form-button"
              variant="danger"
              value="Clear"
              onClick={() => handleClear()}
            >Clear</Button>

            {submitted ? (
              <>
                <footer>{handleFeedback(isCorrect, title, content)}</footer>
              </>
            ) : (
              <></>
            )}
          </Card.Body>
        </>
      ) : (
        <>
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
        </>
      )}
    </Card>
  );
};

export default Cards;
