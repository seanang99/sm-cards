import React, { useState } from "react";
import Modal from "react-bootstrap/Modal";
import allVerses from "../../../resources/memoryVerses.json";
import packGroups from "../../../resources/packs.json";
import Icon from "../../Icon";
import useKeyboardInset from "../../../hooks/useKeyboardInset";
import { readStored, writeStored } from "../../../utils/storage";
import "./style.scss";

const MORE_OPEN_KEY = "morePacksOpen";

// The first group is always shown; the rest sit behind "Show more packs".
const [starterGroup, ...moreGroups] = packGroups;
const morePacks = moreGroups.flatMap((g) => g.packs);

const versesInPack = (pack) => allVerses.filter((v) => v.memory_pack === pack);
const topicOf = (verse) => verse.pack_description || "Other";
const topicsOf = (verses) => [...new Set(verses.map(topicOf))];
const countLabel = (n) => `${n} verse${n === 1 ? "" : "s"}`;

// One tick box for a set of verses: ticked, unticked, or partly ticked.
const SetCheckbox = ({ name, verses, selected, onToggle }) => {
  const count = verses.filter((v) => selected.has(v.id)).length;
  const isPartial = count > 0 && count < verses.length;
  return (
    <label className="set-checkbox">
      <input
        type="checkbox"
        checked={count === verses.length}
        ref={(el) => {
          if (el) {
            el.indeterminate = isPartial;
          }
        }}
        onChange={(e) => onToggle(verses, e.target.checked)}
      />
      <span className="set-checkbox__name">{name}</span>{" "}
      <span className="set-checkbox__count">
        {isPartial ? `${count} of ${verses.length}` : countLabel(verses.length)}
      </span>
    </label>
  );
};

const VerseCheckbox = ({ verse, selected, onToggle }) => (
  <label className="verse-checkbox">
    <input
      type="checkbox"
      checked={selected.has(verse.id)}
      onChange={(e) => onToggle([verse], e.target.checked)}
    />
    <span>
      <strong>{verse.reference}</strong> {verse.title}
    </span>
  </label>
);

const PackRow = ({ pack, selected, onToggle }) => {
  const [open, setOpen] = useState(false);
  const verses = versesInPack(pack);
  const topics = topicsOf(verses);

  return (
    <>
      <div className="pack-row">
        <SetCheckbox name={pack} verses={verses} selected={selected} onToggle={onToggle} />
        <button
          type="button"
          className="pack-row__toggle"
          aria-expanded={open}
          aria-label={`Choose verses in ${pack}`}
          onClick={() => setOpen(!open)}
        >
          <Icon name="chevron-down" />
        </button>
      </div>
      {open ? (
        <div className="pack-row__verses">
          {topics.map((topic) => {
            const topicVerses = verses.filter((v) => topicOf(v) === topic);
            return (
              <React.Fragment key={topic}>
                {topics.length > 1 ? (
                  <SetCheckbox
                    name={topic}
                    verses={topicVerses}
                    selected={selected}
                    onToggle={onToggle}
                  />
                ) : null}
                {topicVerses.map((v) => (
                  <VerseCheckbox key={v.id} verse={v} selected={selected} onToggle={onToggle} />
                ))}
              </React.Fragment>
            );
          })}
        </div>
      ) : null}
    </>
  );
};

const PackGroup = ({ group, packs, ...rowProps }) => (
  <section>
    <h3>{group}</h3>
    {packs.map((pack) => (
      <PackRow key={pack} pack={pack} {...rowProps} />
    ))}
  </section>
);

const SearchResults = ({ term, ...rowProps }) => {
  const query = term.trim().toLowerCase();
  const matches = (...texts) => texts.some((t) => t.toLowerCase().includes(query));

  const packs = packGroups.flatMap(({ group, packs }) =>
    // "Start here" is a heading, not a pack name.
    packs.filter((pack) => matches(pack, group === starterGroup.group ? "" : group))
  );
  const verses = allVerses.filter((v) => matches(v.reference, v.title, topicOf(v)));
  const topics = topicsOf(verses).filter((topic) => matches(topic));

  if (!packs.length && !verses.length) {
    return (
      <p className="pack-selector__empty">
        Nothing matches "{term}". Try a reference such as John 16, or a topic such as prayer.
      </p>
    );
  }
  return (
    <>
      {packs.length ? <PackGroup group="Packs" packs={packs} {...rowProps} /> : null}
      {topics.length ? (
        <section>
          <h3>Topics</h3>
          {topics.map((topic) => (
            <div className="pack-row" key={topic}>
              <SetCheckbox
                name={topic}
                verses={allVerses.filter((v) => topicOf(v) === topic)}
                {...rowProps}
              />
            </div>
          ))}
        </section>
      ) : null}
      {verses.length ? (
        <section>
          <h3>Verses</h3>
          {verses.map((v) => (
            <VerseCheckbox key={v.id} verse={v} {...rowProps} />
          ))}
        </section>
      ) : null}
    </>
  );
};

// Mounted each time the dialog opens, so closing it discards unapplied changes.
const PackSelectorContent = ({ selectedIds, onApply, onHide }) => {
  const [selected, setSelected] = useState(() => new Set(selectedIds));
  const [searchTerm, setSearchTerm] = useState("");
  const [moreOpen, setMoreOpen] = useState(() => readStored(MORE_OPEN_KEY) === true);
  useKeyboardInset();

  const handleToggle = (verses, checked) => {
    const next = new Set(selected);
    verses.forEach((v) => (checked ? next.add(v.id) : next.delete(v.id)));
    setSelected(next);
  };

  const toggleMore = () => {
    setMoreOpen(!moreOpen);
    writeStored(MORE_OPEN_KEY, !moreOpen);
  };

  const rowProps = { selected, onToggle: handleToggle };
  const hiddenCount = allVerses.filter(
    (v) => selected.has(v.id) && morePacks.includes(v.memory_pack)
  ).length;

  return (
    <>
      <Modal.Header closeButton>
        <Modal.Title id="pack-selector-title">Choose verses</Modal.Title>
        <input
          type="search"
          className="pack-selector__search"
          placeholder="Search reference, title or topic"
          aria-label="Search reference, title or topic"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </Modal.Header>

      <Modal.Body>
        {searchTerm.trim() ? (
          <SearchResults term={searchTerm} {...rowProps} />
        ) : (
          <>
            <PackGroup {...starterGroup} {...rowProps} />
            <button
              type="button"
              className="pack-selector__more"
              aria-expanded={moreOpen}
              onClick={toggleMore}
            >
              {moreOpen ? "Hide" : "Show"} more packs ({morePacks.length})
              {!moreOpen && hiddenCount ? `, ${countLabel(hiddenCount)} selected` : ""}
            </button>
            {moreOpen
              ? moreGroups.map((g) => <PackGroup key={g.group} {...g} {...rowProps} />)
              : null}
          </>
        )}
      </Modal.Body>

      <Modal.Footer>
        <button
          type="button"
          className="pack-selector__clear"
          disabled={!selected.size}
          onClick={() => setSelected(new Set())}
        >
          Clear all
        </button>
        <button
          type="button"
          className="pack-selector__apply"
          disabled={!selected.size}
          onClick={() => {
            onApply([...selected]);
            onHide();
          }}
        >
          {selected.size ? `Show ${countLabel(selected.size)}` : "Select a verse"}
        </button>
      </Modal.Footer>
    </>
  );
};

/**
 * Dialog for choosing packs, topics or single verses.
 * @params {show, onHide, selectedIds, onApply} props
 */
const PackSelector = ({ show, onHide, selectedIds, onApply }) => (
  <Modal
    show={show}
    onHide={onHide}
    centered
    scrollable
    fullscreen="sm-down"
    className="pack-selector"
    aria-labelledby="pack-selector-title"
  >
    <PackSelectorContent selectedIds={selectedIds} onApply={onApply} onHide={onHide} />
  </Modal>
);

export default PackSelector;
