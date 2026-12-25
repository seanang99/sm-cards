import { React, useState, useEffect } from "react";
import Cards from "../../Cards";
import TestMode from "../../TestMode";
import NavBar from "../../NavBar";
import Footer from "../../Footer/Footer";
import ScrollToTop from "../../ScrollToTop";
import data from "../../../resources/memoryVerses.json";
import dataPacks from "../../../resources/packs.json";
import "./style.scss";

const HomePage = () => {
  const [testMode, setTestMode] = useState(false);
  const [packs, setPacks] = useState([]);
  const [allVerses, setAllVerses] = useState([]);
  const [verses, setVerses] = useState([]);
  const [selectedPacks, setSelectedPacks] = useState({});
  const [cardIndex, setCardIndex] = useState(0);
  // Test mode answers by verse id, kept here so they survive leaving test mode.
  const [answers, setAnswers] = useState({});

  // Get Memory Packs and all verses on load
  useEffect(() => {
    const getMemoryPack = () => {
      setPacks(dataPacks);
    };
    const getVerses = () => {
      setAllVerses(data);
    };
    getMemoryPack();
    getVerses();
  }, []);

  // Filter verses to display when mvPack is selected
  useEffect(() => {
   const filterMemoryVerses = (packsSelection) => {
         if (!packsSelection || Object.keys(packsSelection).length === 0) {
           return [];
         }

         const selectedVerseIds = new Set();

         // Collect all selected verse IDs from all packs
         Object.keys(packsSelection).forEach((packName) => {
           const packData = packsSelection[packName];
           packData.verses.forEach((verseId) => {
             selectedVerseIds.add(verseId);
           });
         });

         // Filter verses that match the selected IDs
         return allVerses.filter((v) => selectedVerseIds.has(v.id));
       };

       setVerses(filterMemoryVerses(selectedPacks));
     }, [allVerses, selectedPacks]);

     // Back to the first card whenever the verse list changes.
     useEffect(() => setCardIndex(0), [verses]);

     const handlePacksChange = (newSelection) => {
       setSelectedPacks(newSelection);
     };

  return (
    <div className="page-layout">
      <header>
        <NavBar
          isTestMode={true}
          testMode={testMode}
          setTestMode={setTestMode}
          selectedPacks={selectedPacks}
          onPacksChange={handlePacksChange}
          packs={packs}
          allVerses={allVerses}
        />
      </header>

      <div className="page-body">
        {verses.length ? (
          testMode ? (
            <TestMode
              verses={verses}
              // The reset effect runs after render, so the index can briefly be out of range.
              index={Math.min(cardIndex, verses.length - 1)}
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
          )
        ) : (
          <div className="empty-state">
            <h1>Please select memory packs to get started</h1>
            <p>Use "Select Packs" at the top to choose your verses.</p>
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
