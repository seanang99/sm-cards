import React, { useState } from "react";
import Navbar from "react-bootstrap/Navbar";
import Container from "react-bootstrap/Container";
import Button from "react-bootstrap/Button";
import Icon from "../Icon";
import PackSelector from "./PackSelector/PackSelector";

import "./style.scss";

/**
 * Renders NavBar component with enhanced pack selection
 * @params {testMode, setTestMode, selectedIds, onSelectionChange, versions, versionId, onVersionChange} props
 * @returns NavBar component
 */
const NavBar = (props) => {
  const {
    isTestMode,
    testMode,
    setTestMode,
    selectedIds,
    onSelectionChange,
    versions = [],
    versionId,
    onVersionChange,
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
            {versions.length > 1 ? (
              <select
                className="version-select"
                aria-label="Bible version"
                value={versionId}
                onChange={(e) => onVersionChange(e.target.value)}
              >
                {versions.map((v) => (
                  <option key={v.id} value={v.id} title={v.name}>
                    {v.id}
                  </option>
                ))}
              </select>
            ) : null}
            <Button
              variant="outline-primary"
              size="sm"
              className="pack-selector-btn"
              aria-label={`${verseCount}, change selection`}
              onClick={() => setShowPackSelector(true)}
            >
              {verseCount} <Icon name="chevron-down" />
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
