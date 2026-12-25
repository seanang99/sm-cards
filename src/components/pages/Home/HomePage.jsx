import React, { useState } from "react";
import Cards from "../../Cards";
import TestMode from "../../TestMode";
import NavBar from "../../NavBar";
import Footer from "../../Footer/Footer";
import ScrollToTop from "../../ScrollToTop";
import useVerseSelection from "../../../hooks/useVerseSelection";
import "./style.scss";

const HomePage = () => {
  const [testMode, setTestMode] = useState(false);
  const { verses, selectedIds, selectVerses } = useVerseSelection();
  const [cardIndex, setCardIndex] = useState(0);
  // Test mode answers by verse id, kept here so they survive leaving test mode.
  const [answers, setAnswers] = useState({});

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
        />
      </header>

      <div className="page-body">
        {testMode ? (
          <TestMode
            verses={verses}
            index={cardIndex}
            onIndexChange={setCardIndex}
            answers={answers}
            onAnswersChange={setAnswers}
          />
        ) : (
          <div className="study-grid">
            {verses.map((v) => (
              <Cards
                key={v.id}
                title={v.title}
                subtitle={v.reference}
                packDescription={v.pack_description}
                content={v.verse}
              />
            ))}
          </div>
        )}
      </div>
      {/* Would cover the Check button in test mode, where only one card shows. */}
      {testMode ? <></> : <ScrollToTop />}
      <Footer />
    </div>
  );
};

export default HomePage;
