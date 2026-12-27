# Architecture & Code Overview

Technical documentation for **Review Scripture** — a client-only React SPA for memorizing Bible verses by topical pack, with a flashcard/test mode and a memory-match game.

## Tech Stack

- **React 18** (Create React App / `react-scripts`)
- **react-router-dom v6** — client-side routing, lazy-loaded routes
- **react-bootstrap** / Bootstrap 5 — UI components (Navbar, Modal, Form, Card)
- **Sass** — component-scoped `style.scss` files
- No backend: NIV 1984 and pack data ship as static JSON in the bundle, and other Bible versions are static files made at build time (see below). All state is local React state (no Redux/Context)

## Project Structure

```
src/
├── App.js                        # Router root
├── components/
│   ├── Cards/                    # Study mode flashcard
│   ├── Footer/                   # Static footer
│   ├── Memory/                   # Memory-match game (Card, MemoryGame)
│   ├── NavBar/                   # Top nav + PackSelector modal
│   │   └── PackSelector/
│   ├── TestMode/                 # Test mode: one split-page card, options, verse navigation
│   └── pages/
│       ├── Home/HomePage.jsx     # "/" route
│       └── Memory/Memory.jsx     # "/memory" route
├── hooks/                        # useVerseSelection, useBibleVersion, useKeyboardInset
├── mocks/MockVerses.js
├── resources/
│   ├── memoryVerses.json         # Verse data
│   └── packs.json                # Pack names
├── styles/_theme.scss            # Shared colours and typefaces
└── utils/
    ├── checkSM.js                # Answer-checking logic
    └── checkSM.test.js
```

## Routing

```mermaid
flowchart LR
    App["App.js<br/>BrowserRouter"] -->|"/"| Home["HomePage<br/>(lazy-loaded)"]
    App -->|"/memory"| Memory["Memory page"]
    App -->|"*"| NotFound["404: Page not found"]
```

## Component Tree

```mermaid
flowchart TD
    subgraph Home["Route: / (HomePage)"]
        H[HomePage] --> NB1[NavBar]
        NB1 --> PS[PackSelector modal]
        H -->|study| C1[Cards]
        H -->|test| T1[TestMode]
        T1 --> TC[TestCard]
        H --> F1[Footer]
    end

    subgraph MemoryRoute["Route: /memory (Memory)"]
        M[Memory] --> NB2[NavBar]
        M --> MG[MemoryGame]
        MG --> CD[Card]
        M --> F2[Footer]
    end
```

## Bible versions

NIV 1984 is in `resources/memoryVerses.json`. NIV 2011 and NLT are licensed text from API.Bible, so they are **never committed**:

1. `scripts/fetchVerses.js` runs before `npm run build` and writes `public/verses/index.json` and one file per version (git-ignored). Without `API_BIBLE_KEY` it does nothing, and the app offers NIV 1984 only.
2. It reuses the copy on the live site (or the pull request's earlier preview) and calls the API only for new verses, or for everything once the copy is over 25 days old.
3. `netlify/functions/refresh-verses.mjs` checks daily and rebuilds the site once the copy is over 26 days old. API.Bible requires a refresh at least every 30 days; the app stops offering older text.
4. `hooks/useBibleVersion.js` loads the chosen version and falls back to NIV 1984 if it cannot.
5. `utils/trackViews.js` reports shown verses to API.Bible (FUMS), which its licence requires. It is not loaded for NIV 1984.

Netlify environment variables: `API_BIBLE_KEY`, and `BUILD_HOOK_URL` (a Netlify build hook for `main`).

An entry in `memoryVerses.json` with a `version` (two are KJV) shows that label instead of NIV84.

API.Bible text may not be cut, so half verses such as `2 Chronicles 16:9a` show the whole verse in these versions.

## Data Model

`resources/packs.json` — how packs are grouped in the pack selector. The first group is always shown; the rest sit behind "Show more packs". Names match `memory_pack` in the verse data:

```json
{ "group": "Start here", "packs": ["5 Assurances", "TMS 60 - A", "TMS 60 - B"] }
```

`resources/memoryVerses.json` — one entry per verse:

```json
{
  "id": 1,
  "pack": "5 Assurances",
  "memory_pack": "5 Assurances",
  "pack_description": "Lessons on Assurance",
  "reference": "1 John 5:11-12",
  "verse": "And this is the testimony: ...",
  "title": "Assurance of Salvation"
}
```

Both files are imported directly as JS modules (no fetch/API) and filtered on the client.

## HomePage Data Flow (Flashcards)

```mermaid
sequenceDiagram
    participant U as User
    participant NB as NavBar
    participant PS as PackSelector
    participant HP as HomePage
    participant C as Cards
    participant T as TestMode

    HP->>HP: useVerseSelection() — last selection from localStorage, or 5 Assurances
    U->>NB: click the verse count
    NB->>PS: show dialog
    U->>PS: tick packs, topics or verses
    PS->>HP: onApply(verse ids)
    HP->>HP: useVerseSelection() filters the verses and remembers the ids
    HP->>C: render Cards for each verse
    U->>NB: switch from Study to Test
    HP->>T: render one verse, with the answers kept in HomePage
    U->>T: write title + verse, press Check
    T->>T: alignText() for the title and for the verse
    T-->>U: show a separate result for each
```

## Answer Checking (`utils/checkSM.js`)

`alignText(expected, typed, quickMode)` grades one piece of text, and is used for both the title and the verse:

1. Tokenize both sides: lowercase, strip punctuation, split into words.
2. Align the words in order (longest common subsequence). Full mode tolerates small typos (`wordsMatch`); Quick Mode compares first letters only (`firstLetterMatch`).
3. Return `correct`, `accuracy` (0-100), a status per typed word and a matched flag per expected word.

`checkTitleAndVerse` and `checkTitleAndVerseQuick` wrap it to grade a title and verse together.

> `findLCS` / `findLongestCommonSubsequence` exist in the same file but are dead code (commented out) from an abandoned partial-credit/diff scoring attempt.

## Memory Game (`components/Memory`)

```mermaid
flowchart TD
    V[verses prop] --> GC["generateCards():<br/>build card for every reference + every title, shuffle"]
    GC --> Grid[Render card grid]
    Grid --> Click[User clicks a card]
    Click --> Flip[Flip card, add to flippedCards]
    Flip --> Two{2 cards flipped?}
    Two -->|no| Grid
    Two -->|yes| Match{card values equal?}
    Match -->|yes| Matched[Mark matched, increment matchedPairs]
    Match -->|no| Reset[Unflip after 1s]
    Matched --> Win{all pairs matched?}
    Win -->|yes| WinMsg[Show "You Won!"]
    Win -->|no| Grid
```

## Known Issues / Dead Code

| Area | Issue |
|---|---|
| `MemoryGame.resetGame()` | Calls `generateCards()` with no arguments — `generateCards` requires `verses`, so clicking "Play Again" will throw. |
| `MemoryGame` match logic | Cards are built from `[...references, ...titles]` and matched by identical `value`. A reference can only match an identical reference (and likewise for titles) — a title can never match its corresponding reference, so the game as built cannot be won by matching title↔reference pairs. |
| `Memory.jsx` score | `score` passed to `NavBar` is hardcoded `0`; `setScore` is commented out — no scoring on this page. |
| `checkSM.js` | Contains large commented-out LCS/diff-based scoring logic, unused. |
| Data duplication | `pack` and `memory_pack` fields in `memoryVerses.json` appear redundant. |

## Build & Scripts

See the root [README.md](../README.md#available-scripts) for `npm start` / `npm test` / `npm run build`.
