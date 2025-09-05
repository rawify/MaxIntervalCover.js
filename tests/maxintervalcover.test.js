/* eslint-env mocha */
const assert = require("assert");


const { MaxIntervalCover } = require("maxintervalcover");

function toPairs(chosen) {
    return chosen.map((x) => Array.isArray(x) ? [x[0], x[1]] : [x.a, x.b]);
}

function isNonOverlapping(chosen, isHalfOpen = true) {
    return chosen.every((cur, i) => {
      if (i === 0) return true;
      const prev = chosen[i - 1];
      return isHalfOpen ? prev.b <= cur.a : prev.b < cur.a;
    });
  }
const nonOverlapHalfOpen = pairs => pairs.every((p, i) => i === 0 || pairs[i - 1][1] <= p[0]);


// Helper: total covered length (sum of lengths)
function totalLength(chosen) {
    return chosen.reduce((s, { a, b }) => s + (b - a), 0);
}

describe("MaxIntervalCover - basic correctness", function () {
    it("empty input -> empty output", function () {
        const out = MaxIntervalCover([]);
        assert.deepStrictEqual(out, []);
    });

    it("single interval -> same interval", function () {
        const ints = [{ a: 1, b: 5 }];
        const out = MaxIntervalCover(ints);
        assert.deepStrictEqual(toPairs(out), [[1, 5]]);
        assert.strictEqual(totalLength(out), 4);
        assert.ok(isNonOverlapping(out, true));
    });

    it("drops zero-length and negative-length intervals", function () {
        const ints = [{ a: 2, b: 2 }, { a: 3, b: 1 }, { a: 0, b: 0 }];
        const out = MaxIntervalCover(ints);
        assert.deepStrictEqual(out, []); // after normalization, negatives become swapped; zero-length are dropped
    });

    it("normalizes reversed endpoints (b<a) and handles them", function () {
        const ints = [{ a: 10, b: 7 }, { a: 0, b: 2 }];
        const out = MaxIntervalCover(ints);
        assert.deepStrictEqual(toPairs(out), [[0, 2]]);
        assert.ok(isNonOverlapping(out, true));
    });

    it("handles unordered input and overlapping intervals", function () {
        const ints = [{ a: 5, b: 8 }, { a: 1, b: 4 }, { a: 3, b: 6 }];
        const out = MaxIntervalCover(ints);
        // Best: [1,4] + [5,8] => total 6
        assert.deepStrictEqual(toPairs(out), [[1, 4], [5, 8]]);
        assert.strictEqual(totalLength(out), 6);
        assert.ok(isNonOverlapping(out, true));
    });
});

describe("MaxIntervalCover - half-open vs closed semantics", function () {
    it("half-open: touching endpoints are allowed", function () {
        const ints = [{ a: 0, b: 2 }, { a: 2, b: 5 }, { a: 5, b: 6 }];
        const out = MaxIntervalCover(ints, true); // half-open [a,b)
        assert.deepStrictEqual(toPairs(out), [[0, 2], [2, 5], [5, 6]]);
        assert.ok(isNonOverlapping(out, true));
        assert.strictEqual(totalLength(out), 6); // 2 + 3 + 1
    });

    it("closed: touching endpoints are NOT allowed", function () {
        const ints = [{ a: 0, b: 2 }, { a: 2, b: 5 }, { a: 5, b: 6 }];
        const out = MaxIntervalCover(ints, false); // closed [a,b]
        // Best: either [0,2] + [5,6] (length 3) or just [2,5] (length 3); tie-break prefers fewer intervals
        assert.deepStrictEqual(toPairs(out), [[2, 5]]);
        assert.ok(isNonOverlapping(out, false));
        assert.strictEqual(totalLength(out), 3);
    });

    it("closed: intervals that merely touch cannot both be chosen", function () {
        const ints = [{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 2, b: 3 }];
        const out = MaxIntervalCover(ints, false);
        // Best is any single length-1 interval due to touching rules; tie-break prefers 1 interval anyway
        assert.strictEqual(out.length, 2);
        assert.deepStrictEqual(toPairs(out), [[0, 1], [2, 3]]);
        assert.strictEqual(totalLength(out), 2);
        assert.ok(isNonOverlapping(out, false));
    });
});

describe("MaxIntervalCover - tie-breaking (maximize length, then fewer intervals)", function () {
    it("chooses fewer intervals on equal total length", function () {
        const ints = [
            { a: 0, b: 3 }, // length 3
            { a: 0, b: 1 }, // length 1
            { a: 1, b: 2 }, // length 1
            { a: 2, b: 3 }, // length 1
        ];
        const out = MaxIntervalCover(ints, true);
        // [0,3] (len 3) vs [0,1]+[1,2]+[2,3] (len 3) -> choose single interval
        assert.deepStrictEqual(toPairs(out), [[0, 3]]);
        assert.strictEqual(totalLength(out), 3);
    });

    it("tie-breaking with closed intervals too", function () {
        const ints = [
            { a: 0, b: 3 }, // length 3
            { a: 0, b: 1 }, // length 1
            { a: 2, b: 3 }, // length 1
        ];
        const out = MaxIntervalCover(ints, false);
        // [0,3] vs [0,1] + [2,3] (can't take touching [1,2] variant; not present)
        assert.deepStrictEqual(toPairs(out), [[0, 3]]);
    });
});

describe("MaxIntervalCover - fractional and large values", function () {
    it("supports fractional endpoints without truncation", function () {
        const ints = [{ a: 0.1, b: 2.6 }, { a: 2.6, b: 3.1 }, { a: 1.0, b: 1.5 }];
        const out = MaxIntervalCover(ints, true);
        assert.deepStrictEqual(toPairs(out), [[0.1, 2.6], [2.6, 3.1]]);
        // 2.5 + 0.5 = 3.0
        assert.strictEqual(totalLength(out), 3.0);
    });

    it("handles very large coordinates", function () {
        const big = 1e12;
        const ints = [{ a: 0, b: big }, { a: big, b: big + 5 }, { a: -10, b: -5 }];
        const out = MaxIntervalCover(ints, true);
        assert.deepStrictEqual(toPairs(out), [[-10, -5], [0, big], [big, big + 5]]);
        assert.strictEqual(totalLength(out), 5 + big + 5);
    });
});

describe("MaxIntervalCover - identical and nested intervals", function () {
    it("identical intervals: prefers any single one (fewer intervals)", function () {
        const ints = [{ a: 0, b: 5 }, { a: 0, b: 5 }, { a: 0, b: 5 }];
        const out = MaxIntervalCover(ints, true);
        assert.strictEqual(out.length, 1);
        assert.deepStrictEqual(toPairs(out), [[0, 5]]);
    });

    it("nested intervals: pick the longest that dominates", function () {
        const ints = [{ a: 0, b: 10 }, { a: 1, b: 3 }, { a: 4, b: 6 }, { a: 7, b: 9 }];
        const out = MaxIntervalCover(ints, true);
        // [0,10] vs sum of three length 2 intervals = 6; choose the long one
        assert.deepStrictEqual(toPairs(out), [[0, 10]]);
    });
});

describe("MaxIntervalCover - filtering & robustness", function () {
    it("filters out NaN / non-finite endpoints", function () {
        const ints = [
            { a: 0, b: 2 },
            { a: NaN, b: 2 },
            { a: 1, b: Infinity },
            { a: -Infinity, b: 3 },
        ];
        const out = MaxIntervalCover(ints, true);
        assert.deepStrictEqual(toPairs(out), [[0, 2]]);
    });

    it("keeps only beneficial intervals under half-open semantics", function () {
        const ints = [{ a: 0, b: 1 }, { a: 1, b: 2 }, { a: 2, b: 3 }];
        const out = MaxIntervalCover(ints, true);
        assert.deepStrictEqual(toPairs(out), [[0, 1], [1, 2], [2, 3]]);
        assert.ok(isNonOverlapping(out, true));
    });

    it("no mutation of input array", function () {
        const ints = [{ a: 3, b: 4 }, { a: 0, b: 2 }];
        const copy = JSON.parse(JSON.stringify(ints));
        MaxIntervalCover(ints, true);
        assert.deepStrictEqual(ints, copy);
    });
});

describe("Array syntax", function () {
    it("handles case: [[1,9]] -> [[1,9]]", function () {
        const out = MaxIntervalCover([[1, 9]], true);
        assert.deepStrictEqual(toPairs(out), [[1, 9]]);
        assert.ok(nonOverlapHalfOpen(toPairs(out)));
    });

    it("handles case: [[0,3],[4,10]] -> [[0,3],[4,10]]", function () {
        const out = MaxIntervalCover([[0, 3], [4, 10]], true);
        assert.deepStrictEqual(toPairs(out), [[0, 3], [4, 10]]);
        assert.ok(nonOverlapHalfOpen(toPairs(out)));
    });

    it("handles case: [[3,10],[0,4]] -> [[3,10]]", function () {
        const out = MaxIntervalCover([[3, 10], [0, 4]], true);
        assert.deepStrictEqual(toPairs(out), [[3, 10]]);
        assert.ok(nonOverlapHalfOpen(toPairs(out)));
    });

    it("handles case: [[4,10],[1,3],[4,8]] -> [[1,3],[4,10]]", function () {
        const out = MaxIntervalCover([[4, 10], [1, 3], [4, 8]], true);
        assert.deepStrictEqual(toPairs(out), [[1, 3], [4, 10]]);
        assert.ok(nonOverlapHalfOpen(toPairs(out)));
    });

    it("handles case: [[1,3],[2,14],[4,10]] -> [[2,14]]", function () {
        const out = MaxIntervalCover([[1, 3], [2, 14], [4, 10]], true);
        assert.deepStrictEqual(toPairs(out), [[2, 14]]);
        assert.ok(nonOverlapHalfOpen(toPairs(out)));
    });

    it("handles case: [[11,16],[0,5],[6,10],[6,11],[6,16]] -> [[0,5],[6,16]]", function () {
        const out = MaxIntervalCover([[11, 16], [0, 5], [6, 10], [6, 11], [6, 16]], true);
        assert.deepStrictEqual(toPairs(out), [[0, 5], [6, 16]]);
        assert.ok(nonOverlapHalfOpen(toPairs(out)));
    });
});