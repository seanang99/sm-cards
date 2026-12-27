# Handoff: sm-cards

Last updated: 2026-12-27. State: NIV 2011 and NLT (#10) are built in PR #36, with the real text on its preview. Node.js 26 is a separate PR. Sections 1 and 2 describe 2026-12-25.

## 1. Done on 2026-12-25
- **#28 Test mode** (PR #30): split page with the reference and hints beside the answer. Title and verse graded separately. Mistakes hidden until Check, unless "Show mistakes as I type" is on. Hint counter. `<` / `>` and arrow-key navigation. Answers kept when moving between verses. Clear/Check stay above the phone keyboard.
- **Study mode and top bar** (PR #31, reached `main` through #33): new cards, Study / Test control, shared colours and typefaces.
- **#32 Pack selector** (PR #33): starter packs first, the rest behind "Show more packs". Tick a pack, topic or verse. Search covers references, titles, topics and pack names, not verse text. The selection is remembered on the device; first-time visitors start with 5 Assurances.
- **#29 Matching bug** (PR #34): a correct word is no longer marked as a typo because a similar word comes later.

## 2. Verified state
- At PR #34: jest 34/34 (`CI=true npm test -- --watchAll=false`), Playwright 50/50 (`npx playwright test`, mobile + desktop).
- #29: old and new matcher compared on 18,420 random answers. No accuracy or correct/incorrect result changed.
- The owner confirmed on a real phone: test mode layout, Clear/Check staying above the keyboard, and the pack selector's bottom buttons.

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
- The app stays completely non-commercial. The free Bible API plans depend on it.
- NIV 2011 and NLT come from API.Bible as files made at build time, never committed, because the repo is public (#10). See "Bible versions" in `ARCHITECTURE.md`.
- Testing modes must help memorising: no points or leaderboards, and trivia games (#12) wait.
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
Details are in the issues.
1. **Randomise** (#11, part 1): a "Shuffle verses" switch in Test options. Ready to build. Answers are already stored by verse id, so they follow the verse when the order changes.
2. **Missing words** (#11, part 2): agree a mock-up with the owner first, as was done for test mode and the pack selector.
3. **Bible versions** (#10): NIV 2011 and NLT are built and working with the owner's key.
   - After merging #36, run `refresh-verses` once from Netlify's Functions page. It should log `Not due yet`; if `BUILD_HOOK_URL` is missing, it says so.
   - Not confirmed with API.Bible: that storing the app's passages is allowed on the Starter plan, and that "Interlude" may be left out of Psalm 68:19 (NLT).
   - The owner is looking into ESV. It is not on API.Bible, so it needs Crossway's own API.
   - ESV terms bar AI systems from processing the text: agents must use placeholder verses and never fetch or read real ESV text.
4. **Review reminder**, then **"Which reference is this?"** (#11, parts 3 and 4). The second replaces the memory game at `/memory`, which cannot be won and is not linked from the app.

Also open:
- **#5 UI rework**: test mode, study mode and the selector are done. It can probably be closed, since the memory game will be replaced.
- **#4 Documentation** (`ready-for-agent`): the full verse data model and an optional `GLOSSARY.md` remain.
- **#6 UI bugs** (`needs-info`): undecided whether to colour words inside the verse box instead of below it.
- **#12 More games** (`needs-triage`): later.

Workflow (CLAUDE.md): never push to `main`; every change goes through a PR.
