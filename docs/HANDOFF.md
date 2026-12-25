# Handoff: sm-cards

Last updated: 2026-12-25. State: the UI redesign of test mode, study mode and the pack selector is merged to `main` (HEAD `95d520c`, PR #33). The fix for #29 is in the same PR as this update (branch `fix/29-exact-word-matching`).

## 1. Done today
- **#28 Test mode** (PR #30): split page with the reference and hints beside the answer. Title and verse graded separately. Mistakes hidden until Check, unless "Show mistakes as I type" is on. Hint counter. `<` / `>` and arrow-key navigation. Answers kept when moving between verses. Clear/Check stay above the phone keyboard.
- **Study mode and top bar** (PR #31, reached `main` through #33): new cards, Study / Test control, shared colours and typefaces.
- **#32 Pack selector** (PR #33): starter packs first, the rest behind "Show more packs". Tick a pack, topic or verse. Search covers references, titles, topics and pack names, not verse text. The selection is remembered on the device; first-time visitors start with 5 Assurances.
- **#29 Matching bug**: a correct word is no longer marked as a typo because a similar word comes later.

## 2. Verified state
- On the #29 branch: jest 34/34 (`CI=true npm test -- --watchAll=false`), Playwright 50/50 (`npx playwright test`, mobile + desktop).
- #29: old and new matcher compared on 18,420 random answers. No accuracy or correct/incorrect result changed.
- The owner checked the test mode layout on a phone. The keyboard fix and the pack selector were only tested with simulated keyboards and screen sizes.

## 3. Where things are
- `src/components/TestMode/` - test mode (`TestMode.jsx`: options and navigation; `TestCard.jsx`: the card)
- `src/components/Cards/` - study mode card only
- `src/components/NavBar/PackSelector/` - pack selector; groups come from `src/resources/packs.json`
- `src/hooks/useVerseSelection.js` - selected verses, default pack, localStorage
- `src/hooks/useKeyboardInset.js` - publishes the keyboard height as `--keyboard-inset`
- `src/styles/_theme.scss` - shared colours and typefaces (`src/index.css` repeats the teal for Bootstrap overrides)
- `src/utils/checkSM.js` - matching; `alignText` is the entry point used by the UI
- `docs/ARCHITECTURE.md` - component tree and data flow

## 4. Decisions
- Mistakes stay hidden until Check, so a test is real recall and not guided correction.
- Advanced packs sit behind "Show more packs" instead of a Settings screen.
- Cards grow downwards for long verses; nothing scrolls inside a card.
- Up to 8 verses show status dots; larger sets use a "Go to verse" menu, because dots do not fit on a phone.
- Matching picks the most matches, then the most exact ones, then the earliest words.
- Typo tolerance: words of 1-2 letters must be exact, 3-5 letters allow 1 edit, longer words 2.
- Quick Mode reads input as words or initials, whichever count is closer to the verse's word count; ties go to words.

## 5. Gotchas
- CI and Netlify previews only run for PRs into `main`. A PR merged into another PR's branch does not reach `main` by itself.
- Style files are global. `.page-body` is defined by both the Home and Memory pages.
- Bootstrap turns on smooth scrolling, so e2e tests that measure positions must wait for it to settle (`expect.poll`).
- Test answers are kept in memory only; a refresh clears them.
- Old `gh` here: use `gh api repos/seanang99/sm-cards/...` (see `docs/agents/issue-tracker.md`).
- macOS `sed -i` needs a suffix argument.

## 6. What comes next
1. **#11 Testing games** (`ready-for-agent`), suggested order:
   - Randomise cards: smallest piece, works on phones and desktop.
   - Missing words: can build on the test card and its hint blanks.
   - Title and verse matching: `MemoryGame` cannot be won today, because it matches identical text and never a title to its reference. "Play Again" also throws. Nothing in the app links to `/memory`.
2. **#5 UI rework**: test mode, study mode and the selector are done. Decide whether to restyle the memory game under #11 and close this.
3. **#4 Documentation** (`ready-for-agent`): `ARCHITECTURE.md` was updated today; still to do are the full verse data model and an optional `GLOSSARY.md`.
4. **#6 UI bugs** (`needs-info`): the Hint button note is resolved by #28. Still undecided: colouring words inside the verse box instead of below it.
5. **#10 More Bible versions** (`needs-info`): needs a decision on text licensing and on whether a backend is required.
6. **#12 More games** (`needs-triage`): backlog until #11 is done.

Workflow (CLAUDE.md): never push to `main`; every change goes through a PR.
