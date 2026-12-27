import React, { useEffect, useMemo, useState } from "react";
import Cards from "../../Cards";
import TestMode from "../../TestMode";
import NavBar from "../../NavBar";
import Footer from "../../Footer/Footer";
import ScrollToTop from "../../ScrollToTop";
import useVerseSelection from "../../../hooks/useVerseSelection";
import useBibleVersion from "../../../hooks/useBibleVersion";
import { trackViews } from "../../../utils/trackViews";
import "./style.scss";

const HomePage = () => {
  const [testMode, setTestMode] = useState(false);
  const { verses: selectedVerses, selectedIds, selectVerses } = useVerseSelection();
  const { versions, version, loading, failedId, chooseVersion, toVersion } = useBibleVersion();
  const verses = useMemo(() => selectedVerses.map(toVersion), [selectedVerses, toVersion]);
  const [cardIndex, setCardIndex] = useState(0);
  // Test mode answers by version, then verse id. Kept here so they survive leaving test mode.
  const [answers, setAnswers] = useState({});

  const shownTokens = (testMode ? [verses[cardIndex]] : verses)
    .flatMap((v) => v.fumsTokens || [])
    .join(" ");
  useEffect(() => {
    if (shownTokens) {
      trackViews(shownTokens.split(" "));
    }
  }, [shownTokens]);

  const handleSelectionChange = (ids) => {
    selectVerses(ids);
    setCardIndex(0);
  };

  return (
    <div className="page-layout">
      <header>
        <NavBar
          isTestMode={true}
          testMode={testMode}
          setTestMode={setTestMode}
          selectedIds={selectedIds}
          onSelectionChange={handleSelectionChange}
          versions={versions}
          versionId={version.id}
          onVersionChange={chooseVersion}
        />
      </header>

      <div className="page-body">
        {failedId ? (
          <p className="version-message" role="alert">
            {failedId} could not be loaded, so you are seeing {version.id}.
          </p>
        ) : null}
        {loading ? (
          <p className="version-message" role="status">
            Loading verses…
          </p>
        ) : testMode ? (
          <TestMode
            verses={verses}
            index={cardIndex}
            onIndexChange={setCardIndex}
            answers={answers[version.id] || {}}
            onAnswersChange={(update) =>
              setAnswers((all) => ({ ...all, [version.id]: update(all[version.id] || {}) }))
            }
          />
        ) : (
          <div className="study-grid">
            {verses.map((v) => (
              <Cards
                key={v.id}
                title={v.title}
                subtitle={v.reference}
                version={v.version}
                packDescription={v.pack_description}
                content={v.verse}
              />
            ))}
          </div>
        )}
      </div>
      {/* Would cover the Check button in test mode, where only one card shows. */}
      {testMode ? <></> : <ScrollToTop />}
      {version.copyright ? (
        <p className="version-copyright">
          {version.copyright} Text from <a href="https://api.bible">API.Bible</a>, which counts
          verse views anonymously.
        </p>
      ) : null}
      <Footer />
    </div>
  );
};

export default HomePage;
