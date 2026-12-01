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
 * tolerant) — used to drive live per-word feedback.
 */
export function findLongestCommonWordSequence(expectedTokens, userTokens, isEqual) {
    const m = expectedTokens.length, n = userTokens.length;
    const dp = new Array(m + 1).fill().map(() => new Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            if (isEqual(expectedTokens[i - 1], userTokens[j - 1])) {
                dp[i][j] = dp[i - 1][j - 1] + 1;
            } else {
                dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
            }
        }
    }

    // Backtrack to tag which userTokens were actually part of the alignment.
    const userTokenStatuses = userTokens.map((word) => ({
        word,
        matched: false,
        exact: false,
    }));

    let i = m, j = n;
    while (i > 0 && j > 0) {
        if (isEqual(expectedTokens[i - 1], userTokens[j - 1])) {
            userTokenStatuses[j - 1].matched = true;
            userTokenStatuses[j - 1].exact = expectedTokens[i - 1] === userTokens[j - 1];
            i--;
            j--;
        } else if (dp[i - 1][j] >= dp[i][j - 1]) {
            i--;
        } else {
            j--;
        }
    }

    return { matchedCount: dp[m][n], userTokenStatuses };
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
 * Live verse accuracy (0-100) for the in-progress input, using the same
 * tokenizing/alignment as the final check.
 */
export function verseAccuracy(verse, userVerse, quickMode) {
    const expected = tokenize(verse);
    if (!expected.length) return 100;
    const user = quickMode ? quickTokenize(userVerse, expected) : tokenize(userVerse);
    const isEqual = quickMode ? firstLetterMatch : wordsMatch;
    const { matchedCount } = findLongestCommonWordSequence(expected, user, isEqual);
    return Math.round((matchedCount / expected.length) * 100);
}

const alignAndScore = ({ title, verse, userTitle, userVerse }, isEqual, tokenizeUser = (str) => tokenize(str)) => {
    const cTitleTokens = tokenize(title);
    const cVerseTokens = tokenize(verse);
    const uTitleTokens = tokenizeUser(userTitle, cTitleTokens);
    const uVerseTokens = tokenizeUser(userVerse, cVerseTokens);

    const titleAlignment = findLongestCommonWordSequence(cTitleTokens, uTitleTokens, isEqual);
    const verseAlignment = findLongestCommonWordSequence(cVerseTokens, uVerseTokens, isEqual);

    const correctTitle = titleAlignment.matchedCount === cTitleTokens.length
        && titleAlignment.matchedCount === uTitleTokens.length;
    const correctVerse = verseAlignment.matchedCount === cVerseTokens.length
        && verseAlignment.matchedCount === uVerseTokens.length;

    const titleAccuracy = cTitleTokens.length
        ? Math.round((titleAlignment.matchedCount / cTitleTokens.length) * 100)
        : 100;
    const verseAccuracy = cVerseTokens.length
        ? Math.round((verseAlignment.matchedCount / cVerseTokens.length) * 100)
        : 100;

    return {
        correct: correctTitle && correctVerse,
        correctTitle,
        correctVerse,
        titleAccuracy,
        verseAccuracy,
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

    return alignAndScore({ title, verse, userTitle, userVerse }, wordsMatch);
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

    return alignAndScore({ title, verse, userTitle, userVerse }, firstLetterMatch, quickTokenize);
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
