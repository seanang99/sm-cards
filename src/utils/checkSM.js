/* eslint-disable */
// ---- Tolerant word-level matching (issue #9) ----

// Word-length tiers for how many character edits a typo is allowed before a
// word no longer counts as a match. Short words carry too little signal to
// forgive typos safely (e.g. "He" vs "Be" is a real difference, not a
// typo), so they require an exact match.
const SHORT_WORD_MAX_LEN = 2; // 0 edits allowed
const MEDIUM_WORD_MAX_LEN = 5; // <=1 edit allowed
// words longer than MEDIUM_WORD_MAX_LEN allow <=2 edits

/**
 * Standard Levenshtein (edit) distance between two strings.
 */
export function levenshteinDistance(a, b) {
    const m = a.length, n = b.length;
    const dp = new Array(m + 1).fill().map(() => new Array(n + 1).fill(0));

    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;

    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            if (a[i - 1] === b[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1];
            } else {
                dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
            }
        }
    }

    return dp[m][n];
}

const toleranceFor = (word) => {
    if (word.length <= SHORT_WORD_MAX_LEN) return 0;
    if (word.length <= MEDIUM_WORD_MAX_LEN) return 1;
    return 2;
};

/**
 * Proper-mode word equality: exact match, or within typo tolerance.
 */
export function wordsMatch(a, b) {
    if (a === b) return true;
    const tolerance = Math.min(toleranceFor(a), toleranceFor(b));
    return levenshteinDistance(a, b) <= tolerance;
}

/**
 * Quick-mode word equality: first letter only ("CamelHump" check), for
 * fast self-testing.
 */
export function firstLetterMatch(a, b) {
    return a.length > 0 && b.length > 0 && a[0] === b[0];
}

/**
 * Normalizes then splits a string into word tokens: lowercased, punctuation
 * stripped (apostrophes kept so contractions stay one word), extra
 * whitespace collapsed.
 */
export function tokenize(str) {
    return str
        .toLowerCase()
        .replace(/[^\w\s\']|_/g, "")
        .trim()
        .split(/\s+/)
        .filter(Boolean);
}

/**
 * True longest-common-subsequence over word arrays, with a pluggable
 * equality function so "close enough" words (typos, first letters) count
 * as a match. Unlike findLongestCommonSubsequence below, this tolerates
 * gaps (missing/extra words) and repeated words correctly.
 *
 * Returns the LCS length and, for each userTokens entry, whether it was
 * part of the matched alignment (and whether that match was exact or
 * tolerant), plus a matched flag for each expectedTokens entry — used to
 * mark typed and missed words.
 */
export function findLongestCommonWordSequence(expectedTokens, userTokens, isEqual) {
    const m = expectedTokens.length, n = userTokens.length;
    // A match is worth more than all possible exact-match bonuses together, so
    // the most matches always wins, then the most exact ones.
    const matchScore = Math.min(m, n) + 1;
    const score = new Array(m + 1).fill().map(() => new Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            const expected = expectedTokens[i - 1], user = userTokens[j - 1];
            score[i][j] = Math.max(score[i - 1][j], score[i][j - 1]);
            if (isEqual(expected, user)) {
                const bonus = expected === user ? 1 : 0;
                score[i][j] = Math.max(score[i][j], score[i - 1][j - 1] + matchScore + bonus);
            }
        }
    }

    const userTokenStatuses = userTokens.map((word) => ({
        word,
        matched: false,
        exact: false,
    }));
    const expectedMatched = new Array(m).fill(false);

    // Backtrack to tag the matched words. Skipping whenever the score allows it
    // settles ties on the earliest words, which suits a half-finished answer.
    let i = m, j = n, matchedCount = 0;
    while (i > 0 && j > 0) {
        if (score[i][j] === score[i - 1][j]) {
            i--;
        } else if (score[i][j] === score[i][j - 1]) {
            j--;
        } else {
            i--;
            j--;
            matchedCount++;
            expectedMatched[i] = true;
            userTokenStatuses[j].matched = true;
            userTokenStatuses[j].exact = expectedTokens[i] === userTokens[j];
        }
    }

    return { matchedCount, userTokenStatuses, expectedMatched };
}

// Quick mode: the user may type words ("And this is") or bare initials with
// or without spaces ("a t i" / "ati"). Whichever reading yields a token
// count closer to the expected word count wins: spaceless initials give ~1
// letter per expected word, while real words give ~1 token per word.
const quickTokenize = (str, expected) => {
    const words = tokenize(str);
    const letters = words.join("").split("");
    const gap = (user) => Math.abs(user.length - expected.length);
    return gap(letters) < gap(words) ? letters : words;
};

/**
 * Aligns typed text against the expected text (a title or a verse) and
 * grades it. Shared by the live feedback and the final check.
 */
export function alignText(expectedText, userText, quickMode) {
    const expected = tokenize(expectedText);
    const user = quickMode ? quickTokenize(userText, expected) : tokenize(userText);
    const isEqual = quickMode ? firstLetterMatch : wordsMatch;
    const { matchedCount, userTokenStatuses, expectedMatched } =
        findLongestCommonWordSequence(expected, user, isEqual);

    return {
        correct: matchedCount === expected.length && matchedCount === user.length,
        accuracy: expected.length ? Math.round((matchedCount / expected.length) * 100) : 100,
        userTokenStatuses,
        expectedMatched,
    };
}

/**
 * Live verse accuracy (0-100) for the in-progress input.
 */
export function verseAccuracy(verse, userVerse, quickMode) {
    return alignText(verse, userVerse, quickMode).accuracy;
}

const alignAndScore = ({ title, verse, userTitle, userVerse }, quickMode) => {
    const titleResult = alignText(title, userTitle, quickMode);
    const verseResult = alignText(verse, userVerse, quickMode);

    return {
        correct: titleResult.correct && verseResult.correct,
        correctTitle: titleResult.correct,
        correctVerse: verseResult.correct,
        titleAccuracy: titleResult.accuracy,
        verseAccuracy: verseResult.accuracy,
    };
};

/**
 * Proper-mode check: tolerates minor typos (Levenshtein) and validates word
 * order/presence (LCS), rather than requiring an exact string match.
 * @param {*} props
 */
export const checkTitleAndVerse = (props) => {
    const { title, verse, userTitle, userVerse } = props;

    if (typeof userTitle !== 'string' || typeof userVerse !== 'string' || typeof verse !== 'string' || typeof title !== 'string') {
        return;
    }

    return alignAndScore({ title, verse, userTitle, userVerse }, false);
};

/**
 * Quick-mode check: first-letter-per-word ("CamelHump") grading for fast
 * self-testing. Same shape and alignment engine as checkTitleAndVerse,
 * just a looser per-word equality.
 * @param {*} props
 */
export const checkTitleAndVerseQuick = (props) => {
    const { title, verse, userTitle, userVerse } = props;

    if (typeof userTitle !== 'string' || typeof userVerse !== 'string' || typeof verse !== 'string' || typeof title !== 'string') {
        return;
    }

    return alignAndScore({ title, verse, userTitle, userVerse }, true);
};

/**
 * Max words one Hint click may reveal: ~10% of the verse, between 1 and 5.
 */
export const hintMaxStep = (wordCount) => Math.min(5, Math.max(1, Math.ceil(wordCount * 0.1)));

// ---- Legacy helpers ----
// Kept for their own tests below; NOT used by the checks above.
// findLongestCommonSubsequence computes the longest *contiguous* common
// run (classic LCSubstring, not LCSubsequence despite the name), and its
// substring reconstruction uses indexOf, which misattributes matches when
// a word repeats — common in Bible verses ("has", "the", "life", ...).
// See findLongestCommonWordSequence above for the gap-tolerant, repeat-safe
// version actually used by checkTitleAndVerse / checkTitleAndVerseQuick.

export function findLCS(str1, str2) {
    let longest = 0, longestSubstring = "", index = -1;

    for (let i = 0; i < str1.length; i++) {
        for (let j = i + 1; j <= str1.length; j++) {
            const subString = str1.substring(i, j);
            if (str2.includes(subString) && subString.length > longest) {
                longest = subString.length;
                longestSubstring = subString;
                index = i;
            }
        }
    }
    return { longestSubstring, index };
}

/**
 * Function to find the longest common subsequence of 2 arrays
 * @param {*} A
 * @param {*} B
 * @param {*} n
 * @param {*} m
 */
export function findLongestCommonSubsequence(A, B, m, n) {
    //Create new 2D array
    var dp = new Array(m + 1).fill().map(() => Array(n + 1).fill(0));

    // Store length of the longest common substring
    var result = 0;
    var commonWords = [];

    // Updating the dp[][] table in Bottom Up approach
    for (let i = 0; i <= m; i++) {
        for (let j = 0; j <= n; j++) {
            if (i === 0 || j === 0)
                dp[i][j] = 0;
            else if (A[i - 1] == B[j - 1]) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
                result = Math.max(result, dp[i][j]);
                commonWords.push(A[i - 1]);
                // console.log({ word: A[i - 1], commonWords, i, j })
            }
            else {
                dp[i][j] = 0;
            }
        }
    }

    // Find all subStrings
    let i, j, startIndex = 0, endIndex = 0, subStrings = [];
    for (i = 0; i < commonWords.length; i++) {
        let tempArr = [];
        startIndex = A.indexOf(commonWords[i]);
        endIndex = startIndex;

        for (j = i; j < commonWords.length; j++) {
            // If the next few elements are in the same order, add them to tempArr
            if (A[endIndex] === commonWords[j]) {
                tempArr.push(A[endIndex]);
                endIndex++;
            } else {
                break;
            }
        }
        i = j - 1; // fast forward i to last element of confirmed substring
        subStrings.push({ subString: tempArr, startIndex, endIndex });
    }

    return { result, subStrings };
}
/* eslint-enable */
