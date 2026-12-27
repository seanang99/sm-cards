# Handoff: sm-cards

Last updated: 2026-12-27. State: everything is merged to `main` and live (PRs #36 and #37). **Next session starts with Randomise (#11, part 1).**

## 1. Done
2026-12-27:
- **#10 Bible versions** (PR #36): NIV 2011 and NLT from API.Bible, next to NIV 1984. Version menu in the top bar, version label in the top right corner of each card, copyright in the footer, separate test answers per version. How it works: "Bible versions" in `ARCHITECTURE.md`.
- **Node.js 26** (PR #37): `.nvmrc` sets the version for Netlify and GitHub Actions.

2026-12-25: test mode redesign (#28), study mode and top bar, pack selector (#32), matching fix (#29).

## 2. Verified state
- At PR #36: jest 45/45 (`CI=true npm test -- --watchAll=false`), Playwright 68/68 (`npx playwright test`, mobile + desktop).
- Live site: 269 passages in each of NIV 2011 and NLT, none empty.
- `refresh-verses` was run by hand on the live site and logged `Not due yet`. A real refresh has not happened yet: **expect the first around 2027-01-23**, seen as a new deploy in Netlify.

## 3. Where things are
- `src/components/TestMode/` - test mode (`TestMode.jsx`: options and navigation; `TestCard.jsx`: the card)
- `src/components/Cards/` - study mode card only
- `src/components/NavBar/PackSelector/` - pack selector; groups come from `src/resources/packs.json`
- `src/hooks/useVerseSelection.js` - selected verses, default pack, localStorage
- `src/hooks/useBibleVersion.js` - chosen Bible version; loads its file, retries if it stalls, falls back to NIV 1984
- `scripts/fetchVerses.js` - makes the NIV 2011 and NLT files at build time
- `netlify/functions/refresh-verses.mjs` - daily check that rebuilds the site when the text is due for a refresh
- `src/hooks/useKeyboardInset.js` - publishes the keyboard height as `--keyboard-inset`
- `src/styles/_theme.scss` - shared colours and typefaces (`src/index.css` repeats the teal for Bootstrap overrides)
- `src/utils/checkSM.js` - matching; `alignText` is the entry point used by the UI
- `docs/ARCHITECTURE.md` - component tree and data flow

## 4. Decisions
- Mistakes stay hidden until Check, so a test is real recall and not guided correction.
- Advanced packs sit behind "Show more packs" instead of a Settings screen.
- Cards grow downwards for long verses; nothing scrolls inside a card.
- Up to 8 verses show status dots; larger sets use a "Go to verse" menu, because dots do not fit on a phone.
- The app stays completely non-commercial. The free Bible API plans depend on it.
- NIV 2011 and NLT come from API.Bible as files made at build time, never committed, because the repo is public (#10). See "Bible versions" in `ARCHITECTURE.md`.
- Users never call API.Bible for text, and most deploys do not either. The owner wants calls kept to a minimum. One call per passage stays, because API.Bible's view counts are tied to each request.
- Psalm 27:8 and 1 Thessalonians 5:17 stay in King James wording, labelled KJV. Acts 2:42-47 uses only verses 42 and 47 in every version.
- Testing modes must help memorising: no points or leaderboards, and trivia games (#12) wait.
- Matching picks the most matches, then the most exact ones, then the earliest words.
- Typo tolerance: words of 1-2 letters must be exact, 3-5 letters allow 1 edit, longer words 2.
- Quick Mode reads input as words or initials, whichever count is closer to the verse's word count; ties go to words.

## 5. Gotchas
- CI and Netlify previews only run for PRs into `main`. A PR merged into another PR's branch does not reach `main` by itself.
- Style files are global. `.page-body` is defined by both the Home and Memory pages.
- Bootstrap turns on smooth scrolling, so e2e tests that measure positions must wait for it to settle (`expect.poll`).
- Test answers are kept in memory only; a refresh clears them.
- `API_BIBLE_KEY` and `BUILD_HOOK_URL` live only in Netlify. Never put either in the repo or an issue.
- Without the key, local builds offer NIV 1984 only and the version menu is hidden. The e2e tests use placeholder text.
- In Netlify, functions are under Cloud compute > Functions.
- Old `gh` here: use `gh api repos/seanang99/sm-cards/...` (see `docs/agents/issue-tracker.md`).
- macOS `sed -i` needs a suffix argument.

## 6. What comes next
Details are in the issues.
1. **Randomise** (#11, part 1): a "Shuffle verses" switch in Test options. Ready to build. Off by default. Answers are stored by version and verse id, so they follow the verse when the order changes.
2. **Missing words** (#11, part 2): agree a mock-up with the owner first, as was done for test mode and the pack selector.
3. **Bible versions** (#10), what is left:
   - **ESV:** the owner is checking Crossway's terms. It is not on API.Bible, so it needs Crossway's own API. Its terms bar AI systems from processing the text: agents must use placeholder verses and never fetch or read real ESV text.
   - **Owner to ask Biblica** whether the NIV 1984 text may stay in this public repo.
   - **Owner to ask API.Bible** whether storing the app's passages is allowed on the Starter plan, and whether "Interlude" may be left out of Psalm 68:19 (NLT).
4. **Review reminder**, then **"Which reference is this?"** (#11, parts 3 and 4). The second replaces the memory game at `/memory`, which cannot be won and is not linked from the app.

Also open:
- **#5 UI rework**: test mode, study mode and the selector are done. The owner is checking whether it can be closed.
- **#4 Documentation** (`ready-for-agent`): the full verse data model and an optional `GLOSSARY.md` remain.
- **#6 UI bugs** (`needs-info`): undecided whether to colour words inside the verse box instead of below it.
- **#12 More games** (`needs-triage`): later.

Workflow (CLAUDE.md): never push to `main`; every change goes through a PR.
