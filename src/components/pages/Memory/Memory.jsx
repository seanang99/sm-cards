import React from "react";
import NavBar from "../../NavBar";
import Footer from "../../Footer/Footer";
import ScrollToTop from "../../ScrollToTop";
import MemoryGame from "../../Memory/MemoryGame";
import useVerseSelection from "../../../hooks/useVerseSelection";
import "./style.scss";

const Memory = () => {
  const { verses, selectedIds, selectVerses } = useVerseSelection();

  return (
    <div className="page-layout">
      <header>
        <NavBar selectedIds={selectedIds} onSelectionChange={selectVerses} />
      </header>

      <div className="page-body">
        {/* The game deals its cards on mount, so start a new one for a new selection. */}
        <MemoryGame key={selectedIds.join()} verses={verses} />
      </div>
      <ScrollToTop />
      <Footer />
    </div>
  );
};

export default Memory;
