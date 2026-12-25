import {
    alignText,
  verseAccuracy,
  hintMaxStep,
    checkTitleAndVerse,
    checkTitleAndVerseQuick,
    findLCS,
    findLongestCommonSubsequence,
    levenshteinDistance,
    wordsMatch,
    firstLetterMatch,
} from './checkSM';

describe('checkSM', () => {

    const defaultTitle = "Assurance of Salvation"
    const defaultVerse = "And this is the testimony: God has given us eternal life, and this life is in his Son. Whoever has the Son has life; whoever does not have the Son of God does not have life."

    const correct_userTitle = "Assurance of Salvation"
    const correct_userVerse = "And this is the testimony: God has given us eternal life, and this life is in his Son. Whoever has the Son has life; whoever does not have the Son of God does not have life."

    const partially_wrong_userVerse_0 = "this is the testimony: God has given us eternal life, and this life is in his Son. Whoever has the Son has life; whoever does not have the Son of God does not have life."
    const partially_wrong_userVerse_1 = "this and this is the testimony: God has given us eternal life, and this life is in his Son. Whoever has the Son has life; whoever does not have the Son of God does not have life."

    const wrong_userTitle = "Assurance of Forgiveness"
    const wrong_userVerse = "Therefore, if anyone is in Christ, he is a new creation; the old has gone, the new has come!"

    test('default correct title and verse', () => {
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: correct_userVerse
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: true, correctTitle: true, correctVerse: true, titleAccuracy: 100, verseAccuracy: 100 }

        expect(res).toEqual(ex_res);
    })

    test('incorrect title but correct verse should be marked incorrect overall', () => {
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: wrong_userTitle,
            userVerse: correct_userVerse
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: false, correctTitle: false, correctVerse: true, titleAccuracy: 67, verseAccuracy: 100 }

        expect(res).toEqual(ex_res);
    })

    test('correct title but incorrect verse should be marked incorrect overall', () => {
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: wrong_userVerse,
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: false, correctTitle: true, correctVerse: false, titleAccuracy: 100, verseAccuracy: 14 }

        expect(res).toEqual(ex_res);
    })

    test('correct title but verse missing a word should be marked incorrect overall', () => {
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: partially_wrong_userVerse_0,
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: false, correctTitle: true, correctVerse: false, titleAccuracy: 100, verseAccuracy: 97 }

        expect(res).toEqual(ex_res);
    })

    test('correct title but verse with an extra word should be marked incorrect overall', () => {
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: partially_wrong_userVerse_1,
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: false, correctTitle: true, correctVerse: false, titleAccuracy: 100, verseAccuracy: 100 }

        expect(res).toEqual(ex_res);
    })


    test('completely incorrect title and verse should be marked incorrect overall', () => {
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: wrong_userTitle,
            userVerse: wrong_userVerse
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: false, correctTitle: false, correctVerse: false, titleAccuracy: 67, verseAccuracy: 14 }
        expect(res).toEqual(ex_res);
    })

    test('a single-character typo in one word is still marked correct (typo tolerance)', () => {
        // "life" -> "lifee" (one inserted letter), everything else exact
        const typo_userVerse = "And this is the testimony: God has given us eternal life, and this life is in his Son. Whoever has the Son has lifee; whoever does not have the Son of God does not have life."
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: typo_userVerse,
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: true, correctTitle: true, correctVerse: true, titleAccuracy: 100, verseAccuracy: 100 }

        expect(res).toEqual(ex_res);
    })

    test('a word-order swap (no missing/extra words) is marked incorrect', () => {
        // "this is" swapped to "is this", nothing added or removed
        const swapped_userVerse = "And is this the testimony: God has given us eternal life, and this life is in his Son. Whoever has the Son has life; whoever does not have the Son of God does not have life."
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: swapped_userVerse,
        }

        const res = checkTitleAndVerse(data)
        const ex_res = { correct: false, correctTitle: true, correctVerse: false, titleAccuracy: 100, verseAccuracy: 97 }

        expect(res).toEqual(ex_res);
    })

    test('quick mode marks a fully misspelled verse correct when every first letter matches', () => {
        const camelHump_userVerse = "Ad tis is t tmny: G hs gvn u etrnl lf, ad tis lf is i hs S. Wvr hs t S hs lf; wvr ds nt hv t S o G ds nt hv lf."
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: camelHump_userVerse,
        }

        const quickRes = checkTitleAndVerseQuick(data)
        expect(quickRes).toEqual({ correct: true, correctTitle: true, correctVerse: true, titleAccuracy: 100, verseAccuracy: 100 })

        // The same heavily-misspelled input must still fail under the strict Proper-mode check
        const properRes = checkTitleAndVerse(data)
        expect(properRes.correct).toBe(false)
    })

    test('quick mode marks a verse incorrect when a first letter is wrong', () => {
        const data = {
            title: defaultTitle,
            verse: defaultVerse,
            userTitle: correct_userTitle,
            userVerse: wrong_userVerse,
        }

        const res = checkTitleAndVerseQuick(data)
        const ex_res = { correct: false, correctTitle: true, correctVerse: false, titleAccuracy: 100, verseAccuracy: 33 }

        expect(res).toEqual(ex_res);
    })
})

describe('levenshteinDistance', () => {
    test('identical strings have distance 0', () => {
        expect(levenshteinDistance('life', 'life')).toBe(0);
    })

    test('counts a single insertion as distance 1', () => {
        expect(levenshteinDistance('life', 'lifee')).toBe(1);
    })

    test('counts a transposition as distance 2 (no transposition operation)', () => {
        expect(levenshteinDistance('life', 'lief')).toBe(2);
    })
})

describe('wordsMatch', () => {
    test('short words (<=2 chars) require an exact match', () => {
        expect(wordsMatch('he', 'be')).toBe(false);
        expect(wordsMatch('he', 'he')).toBe(true);
    })

    test('medium words (3-5 chars) tolerate a single edit', () => {
        expect(wordsMatch('life', 'lifee')).toBe(true);
        expect(wordsMatch('life', 'lief')).toBe(false); // distance 2, over tolerance
    })

    test('long words (>5 chars) tolerate up to two edits', () => {
        expect(wordsMatch('testimony', 'testimny')).toBe(true); // distance 1
        expect(wordsMatch('testimony', 'salvation')).toBe(false);
    })
})

describe('firstLetterMatch', () => {
    test('matches on first letter regardless of the rest of the word', () => {
        expect(firstLetterMatch('testimony', 'tmny')).toBe(true);
        expect(firstLetterMatch('testimony', 'salvation')).toBe(false);
    })
})

describe('FindLongestCommonSubsequence', () => {

    // Driver Code
    let A = ["And", "this", "is", "the", "testimony", "God", "has", "given", "eternal", "life"];
    let B = ["And", "this", "a", "is", "the", "testimony", "given"];
    let C = ["what", "is", "this", "testimony"]

    const defaultVerse = "And this is the testimony: God has given us eternal life, and this life is in his Son. Whoever has the Son has life; whoever does not have the Son of God does not have life."
    const alternateVerse = "hello world, God has given us eternal life, and this life is in his Son. whoever does not have the Son of God does not have life."


    test('default', () => {
        const results = { result: 3, subStrings: [{ subString: ['And', 'this', 'is', 'the', 'testimony'], startIndex: 0, endIndex: 5 }, { subString: ['given'], startIndex: 7, endIndex: 8 }] }
        expect(findLongestCommonSubsequence(A, B, A.length, B.length)).toStrictEqual(results);
    })

    test('B & C', () => {
        const results = { result: 1, subStrings: [{ subString: ["this"], startIndex: 1, endIndex: 2 }, { subString: ["is"], startIndex: 3, endIndex: 4 }, { subString: ["testimony"], startIndex: 5, endIndex: 6 }] }
        expect(findLongestCommonSubsequence(B, C, B.length, C.length)).toStrictEqual(results);
    })

    test('longestSubString', () => {
        expect(findLCS(alternateVerse, defaultVerse)).toEqual({ longestSubstring: " God has given us eternal life, and this life is in his Son. ", index: 12 });
    })
})
describe("quick mode initials without spaces", () => {
  const verse = "And this is the testimony: God has given us eternal life, and this life is in his Son. He who has the Son has life; he who does not have the Son of God does not have life.";
  const initials = "atittghguelatliihshwhtshlhwdnhtsogdnhl";

  it("scores a run-together initials string as 100%", () => {
    expect(verseAccuracy(verse, initials, true)).toBe(100);
    const res = checkTitleAndVerseQuick({ title: "Can be assured", verse, userTitle: "cba", userVerse: initials });
    expect(res.correctVerse).toBe(true);
  });

  it("scores the spaced form the same", () => {
    expect(verseAccuracy(verse, initials.split("").join(" "), true)).toBe(100);
  });

  it("handles partial spacing and full words in quick mode", () => {
    expect(verseAccuracy(verse, "atit tghg uelat liihshwh tshlhwdnhtsogdnhl", true)).toBe(100);
    expect(verseAccuracy(verse, verse, true)).toBe(100);
  });

  it("reports the user's reported string (one wrong initial) as near 100%", () => {
    expect(verseAccuracy(verse, "atittghguelatlinhshwhtshlhwdnhtsogdnhl", true)).toBeGreaterThanOrEqual(95);
  });
});

describe("hintMaxStep", () => {
  it("scales ~10% of verse length, clamped to 1..5", () => {
    expect([1, 3, 10, 11, 21, 33, 41, 200].map(hintMaxStep)).toEqual([1, 1, 1, 2, 3, 4, 5, 5]);
  });
});

describe("quick mode on very short verses", () => {
  it("reads 'jw' as initials for a 2-word verse", () => {
    expect(verseAccuracy("Jesus wept", "jw", true)).toBe(100);
  });

  it("reads a single real word as a word, not letters", () => {
    expect(verseAccuracy("Jesus wept", "Jesus", true)).toBe(50);
  });

  it("scores 'ati' as initials for a 3-word verse", () => {
    expect(verseAccuracy("And this is", "ati", true)).toBe(100);
  });

  it("ties between words and letters resolve to words", () => {
    // 3-word verse, 2 real words typed: word and letter readings are equally far from 3 tokens
    expect(verseAccuracy("He is risen", "he is", true)).toBe(67);
  });

  it("handles a 1-word verse", () => {
    expect(verseAccuracy("Amen", "a", true)).toBe(100);
    expect(verseAccuracy("Amen", "amen", true)).toBe(100);
    expect(verseAccuracy("Amen", "x", true)).toBe(0);
  });
});

describe("alignText", () => {
  it("flags which expected words were missed and which typed words are extra", () => {
    const res = alignText("God is faithful always", "God really is faithful", false);
    expect(res.correct).toBe(false);
    expect(res.accuracy).toBe(75);
    expect(res.expectedMatched).toEqual([true, true, true, false]);
    expect(res.userTokenStatuses.map((s) => s.matched)).toEqual([true, false, true, true]);
  });

  it("prefers an exact word over a similar later one (#29)", () => {
    const res = alignText("in his Son. He who has the Son", "in his Son", false);
    expect(res.userTokenStatuses.map((s) => s.exact)).toEqual([true, true, true]);
    expect(res.expectedMatched).toEqual([true, true, true, false, false, false, false, false]);
  });

  it("still takes more matches over exact ones", () => {
    // Matching "has" exactly would leave "son" with nothing to match.
    const res = alignText("his son has", "has son", false);
    expect(res.userTokenStatuses.map((s) => s.matched)).toEqual([true, true]);
    expect(res.userTokenStatuses.map((s) => s.exact)).toEqual([false, true]);
  });
});
