import test from "node:test";
import assert from "node:assert/strict";
import {
  InvalidInput,
  formatCents,
  splitBill,
  splitState,
  parseDollarsToCents,
  grandTotalCents,
} from "../src/lib/split.js";

test("known answer: $100.00, 4 people, 18% tip gives $29.50 each", () => {
  const shares = splitBill({ totalCents: 10000, people: 4, tipPercent: 18 });
  assert.deepEqual(shares, [2950, 2950, 2950, 2950]);
  assert.equal(
    shares.reduce((a, b) => a + b, 0),
    11800,
  );
  assert.equal(grandTotalCents(10000, 18), 11800);
});

test("a single cent goes to the first plate and nothing is lost", () => {
  const shares = splitBill({ totalCents: 1, people: 3, tipPercent: 0 });
  assert.deepEqual(shares, [1, 0, 0]);
  assert.equal(
    shares.reduce((a, b) => a + b, 0),
    1,
  );
});

test("remainder cents are spread with at most one cent between shares", () => {
  const shares = splitBill({ totalCents: 100, people: 7, tipPercent: 0 });
  assert.deepEqual(shares, [15, 15, 14, 14, 14, 14, 14]);
  assert.equal(
    shares.reduce((a, b) => a + b, 0),
    100,
  );
  assert.equal(Math.max(...shares) - Math.min(...shares), 1);
});

test("the shares always sum to the grand total across a wide range", () => {
  const tips = [0, 5, 12.5, 18, 100];
  for (let total = 0; total <= 2000; total += 1) {
    for (let people = 1; people <= 24; people += 1) {
      for (const tip of tips) {
        const shares = splitBill({
          totalCents: total,
          people,
          tipPercent: tip,
        });
        const grand = grandTotalCents(total, tip);
        assert.equal(shares.length, people);
        assert.equal(
          shares.reduce((a, b) => a + b, 0),
          grand,
          `total ${total}, people ${people}, tip ${tip}`,
        );
        for (const share of shares) {
          assert.ok(Number.isInteger(share) && share >= 0);
          assert.ok(share <= grand);
        }
        if (people > 1) {
          assert.ok(Math.max(...shares) - Math.min(...shares) <= 1);
        }
      }
    }
  }
});

test("zero total and one person are valid", () => {
  assert.deepEqual(splitBill({ totalCents: 0, people: 1, tipPercent: 0 }), [0]);
  assert.deepEqual(
    splitBill({ totalCents: 0, people: 24, tipPercent: 100 }),
    Array(24).fill(0),
  );
});

test("rejects totals outside 0 to $1,000,000.00", () => {
  for (const totalCents of [-1, 100_000_001, 1.5, NaN, Infinity]) {
    assert.throws(
      () => splitBill({ totalCents, people: 2, tipPercent: 0 }),
      InvalidInput,
    );
  }
});

test("rejects people outside 1 to 24 and non-whole people", () => {
  for (const people of [0, 25, 1.5, NaN]) {
    assert.throws(
      () => splitBill({ totalCents: 100, people, tipPercent: 0 }),
      InvalidInput,
    );
  }
});

test("rejects tips outside 0 to 100 and non-finite tips", () => {
  for (const tipPercent of [-1, 101, NaN, Infinity]) {
    assert.throws(
      () => splitBill({ totalCents: 100, people: 2, tipPercent }),
      InvalidInput,
    );
  }
});

test("a refused call does not change the inputs it was given", () => {
  const input = { totalCents: 100, people: 2, tipPercent: 0 };
  assert.throws(() => splitBill({ ...input, people: 0 }), InvalidInput);
  assert.deepEqual(input, { totalCents: 100, people: 2, tipPercent: 0 });
});

test("parses typed dollars with symbols, spaces and commas", () => {
  assert.equal(parseDollarsToCents("$1,000.50"), 100050);
  assert.equal(parseDollarsToCents(" 42 "), 4200);
  assert.equal(parseDollarsToCents("0.5"), 50);
  assert.equal(parseDollarsToCents(12.34), 1234);
});

test("accepts a trailing point while the user is still typing", () => {
  assert.equal(parseDollarsToCents("100."), 10000);
  assert.equal(parseDollarsToCents("100.5"), 10050);
});

test("rejects text, more than two decimals, negatives, and invalid strings", () => {
  for (const bad of ["", "abc", "42.505", "-1", "1e3", "12,34,56"]) {
    assert.throws(() => parseDollarsToCents(bad), InvalidInput);
  }
});

test("rejects negative amounts passed as numbers", () => {
  for (const bad of [-1, -0.01, -100, -1.5]) {
    assert.throws(() => parseDollarsToCents(bad), InvalidInput);
  }
});

test("accepts zero as a valid amount", () => {
  assert.equal(parseDollarsToCents(0), 0);
  assert.equal(parseDollarsToCents("0"), 0);
  assert.equal(parseDollarsToCents("$0.00"), 0);
});

test("handles large totals at maximum limit", () => {
  // $1,000,000.00 = 100,000,000 cents
  assert.equal(parseDollarsToCents(1000000), 100_000_000);
  assert.equal(parseDollarsToCents("$1,000,000.00"), 100_000_000);
  const shares = splitBill({
    totalCents: 100_000_000,
    people: 24,
    tipPercent: 0,
  });
  assert.equal(
    shares.reduce((a, b) => a + b, 0),
    100_000_000,
  );
});

test("spread with maximum people (24)", () => {
  const shares = splitBill({ totalCents: 100, people: 24, tipPercent: 0 });
  assert.equal(shares.length, 24);
  assert.equal(
    shares.reduce((a, b) => a + b, 0),
    100,
  );
  assert.equal(Math.max(...shares) - Math.min(...shares), 1);
});

test("formats cents with a thousands separator and two decimals", () => {
  assert.equal(formatCents(2950), "$29.50");
  assert.equal(formatCents(100000000), "$1,000,000.00");
  assert.equal(formatCents(5), "$0.05");
  assert.equal(formatCents(0), "$0.00");
});

test("splitState exposes the grand total and the shares together", () => {
  const state = splitState({ totalCents: 10000, people: 4, tipPercent: 18 });
  assert.equal(state.grandTotalCents, 11800);
  assert.equal(
    state.shares.reduce((a, b) => a + b, 0),
    state.grandTotalCents,
  );
});
