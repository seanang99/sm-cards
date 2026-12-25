import React, { useState } from "react";
import Navbar from "react-bootstrap/Navbar";
import Container from "react-bootstrap/Container";
import Button from "react-bootstrap/Button";
import PackSelector from "./PackSelector/PackSelector";

import "./style.scss";

/**
 * Renders NavBar component with enhanced pack selection
 * @params {testMode, setTestMode, selectedIds, onSelectionChange} props
 * @returns NavBar component
 */
const NavBar = (props) => {
  const {
    isTestMode,
    testMode,
    setTestMode,
    selectedIds,
    onSelectionChange,
  } = props;

  const [showPackSelector, setShowPackSelector] = useState(false);

  const verseCount = `${selectedIds.length} verse${selectedIds.length === 1 ? "" : "s"}`;

  return (
    <>
      <Navbar fixed="top" expand="lg">
        <Container>
          <Navbar.Brand href="/">SM</Navbar.Brand>

          <div className="nav-bar__right">
            {/* <p className="nav-bar__score">Score: {score}</p> */}
            {isTestMode ? (
              <>
                <div className="mode-switch" role="group" aria-label="Mode">
                  <button type="button" aria-pressed={!testMode} onClick={() => setTestMode(false)}>
                    Study
                  </button>
                  <button type="button" aria-pressed={testMode} onClick={() => setTestMode(true)}>
                    Test
                  </button>
                </div>
              </>
            ) : (
              <></>
            )}
            <Button
              variant="outline-primary"
              size="sm"
              className="pack-selector-btn"
              aria-label={`${verseCount}, change selection`}
              onClick={() => setShowPackSelector(true)}
            >
              {verseCount} &#9662;
            </Button>
          </div>
        </Container>
      </Navbar>

      <PackSelector
        show={showPackSelector}
        onHide={() => setShowPackSelector(false)}
        selectedIds={selectedIds}
        onApply={onSelectionChange}
      />
    </>
  );
};

export default NavBar;
