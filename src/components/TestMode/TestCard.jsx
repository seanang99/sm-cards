import React, { useDeferredValue, useEffect, useRef, useState } from "react";
import { alignText, hintMaxStep, tokenize } from "../../utils/checkSM";

// Renders the original words, passing each one its token index so it lines up
// with alignText(). Punctuation on its own is not a token.
const mapWords = (text, render) => {
  let token = 0;
  return text.split(/\s+/).map((word, i) => (
    <React.Fragment key={i}>
      {tokenize(word).length ? render(word, token++) : word}{" "}
    </React.Fragment>
  ));
};

// Marks the missed words, with neighbours sharing one highlight.
const MissedWords = ({ text, matched }) => {
  let token = 0;
  const runs = [];
  text.split(/\s+/).forEach((word) => {
    const last = runs[runs.length - 1];
    // Punctuation on its own stays with the words before it.
    const missed = tokenize(word).length ? !matched[token++] : Boolean(last?.missed);
    if (last?.missed === missed) {
      last.words.push(word);
    } else {
      runs.push({ missed, words: [word] });
    }
  });
  return runs.map(({ missed, words }, i) => (
    <React.Fragment key={i}>
      {missed ? <mark>{words.join(" ")}</mark> : words.join(" ")}{" "}
    </React.Fragment>
  ));
};

const TypedWords = ({ statuses }) =>
  statuses.map(({ word, matched, exact }, i) => (
    <React.Fragment key={i}>
      <span className={`word ${!matched ? "word__extra" : exact ? "word__correct" : "word__typo"}`}>
        {word}
      </span>{" "}
    </React.Fragment>
  ));

const LiveFeedback = ({ expected, typed, quickMode }) => {
  // Keeps typing responsive on long verses.
  const text = useDeferredValue(typed);
  if (!text.trim()) {
    return null;
  }
  const { accuracy, userTokenStatuses } = alignText(expected, text, quickMode);
  return (
    <div className="live-feedback">
      <p className="live-accuracy">{accuracy}% match</p>
      {quickMode ? null : <TypedWords statuses={userTokenStatuses} />}
    </div>
  );
};

const Result = ({ name, expected, typed, quickMode }) => {
  const { correct, userTokenStatuses, expectedMatched } = alignText(expected, typed, quickMode);
  const missed = expectedMatched.filter((m) => !m).length;
  const extra = userTokenStatuses.filter((s) => !s.matched).length;
  const summary = [
    missed ? `${missed} word${missed > 1 ? "s" : ""} missed` : "",
    extra ? `${extra} extra or wrong` : "",
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className={`result result--${correct ? "correct" : "wrong"}`} data-testid={`result-${name}`}>
      <p className="result__summary">
        {name}: <strong>{correct ? "correct" : summary}</strong>
      </p>
      {correct || quickMode ? null : (
        <>
          <p className="result__text">
            <TypedWords statuses={userTokenStatuses} />
          </p>
          <p className="result__summary">{name} with missed words marked</p>
        </>
      )}
      <p className="result__text result__expected">
        <MissedWords text={expected} matched={expectedMatched} />
      </p>
    </div>
  );
};

/**
 * Split-page test card: reference and hints on one side, the answer or its
 * result on the other.
 * @params {verse, answer, onChange, onClear, quickMode, liveFeedback} props
 */
const TestCard = ({ verse, answer, onChange, onClear, quickMode, liveFeedback }) => {
  const [showBlankErrors, setShowBlankErrors] = useState(false);
  const headingRef = useRef(null);

  const { title, verse: content, reference, version, memory_pack: pack } = verse;
  const { hints, hintCount, checked } = answer;
  const wordCount = tokenize(content).length;
  const titleError = showBlankErrors && !answer.title.trim();
  const verseError = showBlankErrors && !answer.verse.trim();

  // The result is a different height from the fields, so bring its start back into view.
  useEffect(() => {
    if (checked) {
      headingRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [checked]);

  const handleCheck = () => {
    const complete = Boolean(answer.title.trim() && answer.verse.trim());
    setShowBlankErrors(!complete);
    if (complete) {
      onChange({ checked: true });
    }
  };

  const handleHint = () => {
    const hidden = Array.from({ length: wordCount }, (_, i) => i).filter((i) => !hints.includes(i));
    const step = 1 + Math.floor(Math.random() * hintMaxStep(wordCount));
    hidden.sort(() => Math.random() - 0.5);
    onChange({ hints: [...hints, ...hidden.slice(0, step)], hintCount: hintCount + 1 });
  };

  const handleClear = () => {
    setShowBlankErrors(false);
    onClear();
  };

  const isCorrect =
    checked &&
    alignText(title, answer.title, quickMode).correct &&
    alignText(content, answer.verse, quickMode).correct;

  return (
    <article className="test-card">
      <div className="test-card__prompt">
        <p>{pack}</p>
        <h1>
          {reference} <span className="version-tag">{version}</span>
        </h1>
        {hints.length && !checked ? (
          <p className="hint-text">
            {mapWords(content, (word, i) => (hints.includes(i) ? word : "___"))}
          </p>
        ) : null}
        <div className="test-card__hint-bar">
          <p className="hint-count">Hints given: {hintCount}</p>
          {checked ? null : (
            <button
              type="button"
              className="test-btn"
              onClick={handleHint}
              disabled={hints.length >= wordCount}
            >
              {hintCount ? "Another hint" : "Hint"}
            </button>
          )}
        </div>
      </div>

      <div className="test-card__answer">
        <div className="test-card__content">
          <div role="status">
            {checked ? (
              <>
                <h2
                  ref={headingRef}
                  className={`feedback feedback--${isCorrect ? "correct" : "wrong"}`}
                >
                  {isCorrect ? "Correct" : "Not quite"}
                </h2>
                <Result name="Title" expected={title} typed={answer.title} quickMode={quickMode} />
                <Result name="Verse" expected={content} typed={answer.verse} quickMode={quickMode} />
              </>
            ) : null}
          </div>
          {checked ? null : (
            <>
              <label htmlFor="test-title">Title</label>
              <input
                id="test-title"
                type="text"
                autoComplete="off"
                value={answer.title}
                aria-invalid={titleError}
                aria-describedby={titleError ? "test-title-error" : undefined}
                onChange={(e) => onChange({ title: e.target.value })}
                onKeyDown={(e) => e.key === "Escape" && e.target.blur()}
              />
              {titleError ? (
                <p id="test-title-error" className="field-error">Title cannot be blank</p>
              ) : null}
              {liveFeedback ? (
                <LiveFeedback expected={title} typed={answer.title} quickMode={quickMode} />
              ) : null}

              <label htmlFor="test-verse">Verse</label>
              {/* data-value mirrors the text so the field grows with it (see style.scss). */}
              <div className="grow-field" data-value={answer.verse}>
                <textarea
                  id="test-verse"
                  rows={4}
                  autoComplete="off"
                  spellCheck={false}
                  value={answer.verse}
                  aria-invalid={verseError}
                  aria-describedby={verseError ? "test-verse-error" : undefined}
                  onChange={(e) => onChange({ verse: e.target.value })}
                  onKeyDown={(e) => e.key === "Escape" && e.target.blur()}
                />
              </div>
              {verseError ? (
                <p id="test-verse-error" className="field-error">Verse cannot be blank</p>
              ) : null}
              {liveFeedback ? (
                <LiveFeedback expected={content} typed={answer.verse} quickMode={quickMode} />
              ) : null}
            </>
          )}
        </div>
        <div className="test-card__actions">
          <button type="button" className="test-btn test-btn--quiet" onClick={handleClear}>
            Clear
          </button>
          {checked ? (
            <button
              type="button"
              className="test-btn test-btn--primary"
              onClick={() => onChange({ checked: false })}
            >
              Edit answer
            </button>
          ) : (
            <button type="button" className="test-btn test-btn--primary" onClick={handleCheck}>
              Check
            </button>
          )}
        </div>
      </div>
    </article>
  );
};

export default TestCard;
