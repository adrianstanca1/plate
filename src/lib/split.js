// Plate's arithmetic. Every function here takes only its inputs and returns a new value,
// so the rules can be checked without a screen. All money is integer cents.

export const MIN_TOTAL_CENTS = 0;
export const MAX_TOTAL_CENTS = 100_000_000; // $1,000,000.00
export const MIN_PEOPLE = 1;
export const MAX_PEOPLE = 24;
export const MIN_TIP_PERCENT = 0;
export const MAX_TIP_PERCENT = 100;

export class InvalidInput extends Error {
  constructor(message, field) {
    super(message);
    this.name = "InvalidInput";
    this.field = field;
  }
}

function grouped(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Turn typed dollars into integer cents. Accepts "$1,000.5", " 42 ", "0.5". */
export function parseDollarsToCents(value) {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value < 0)
      throw new InvalidInput("Enter a number.", "total");
    return Math.round(value * 100);
  }
  const text = String(value).trim().replace(/\s/g, "");
  if (text === "") throw new InvalidInput("Enter an amount.", "total");
  const body = text.replace(/^\$/, "");
  if (!/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{0,2})?$/.test(body)) {
    throw new InvalidInput("Use dollars and cents, like 42.50.", "total");
  }
  const [dollars, cents = "0"] = body.replace(/,/g, "").split(".");
  return Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
}

/** Integer cents as a dollar string with a thousands separator. */
export function formatCents(cents) {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${grouped(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, "0")}`;
}

function assertTotal(totalCents) {
  if (
    !Number.isInteger(totalCents) ||
    totalCents < MIN_TOTAL_CENTS ||
    totalCents > MAX_TOTAL_CENTS
  ) {
    throw new InvalidInput(
      "Total must be between $0.00 and $1,000,000.00.",
      "total",
    );
  }
}

function assertPeople(people) {
  if (!Number.isInteger(people) || people < MIN_PEOPLE || people > MAX_PEOPLE) {
    throw new InvalidInput(
      "Choose a whole number of people from 1 to 24.",
      "people",
    );
  }
}

function assertTip(tipPercent) {
  if (
    !Number.isFinite(tipPercent) ||
    tipPercent < MIN_TIP_PERCENT ||
    tipPercent > MAX_TIP_PERCENT
  ) {
    throw new InvalidInput("Tip must be between 0% and 100%.", "tip");
  }
}

/** The grand total in cents: the bill plus the tip, rounded once. */
export function grandTotalCents(totalCents, tipPercent) {
  assertTotal(totalCents);
  assertTip(tipPercent);
  return totalCents + Math.round((totalCents * tipPercent) / 100);
}

/**
 * Split the grand total into `people` integer-cent shares.
 * The leftover cents go to the first plates, so shares differ by at most one cent
 * and the sum is exactly the grand total. Never rounds away a cent.
 */
export function splitBill({ totalCents, people, tipPercent }) {
  assertTotal(totalCents);
  assertPeople(people);
  assertTip(tipPercent);

  const grandTotal = grandTotalCents(totalCents, tipPercent);
  const base = Math.floor(grandTotal / people);
  const remainder = grandTotal % people;

  return Array.from(
    { length: people },
    (_, index) => base + (index < remainder ? 1 : 0),
  );
}

export function splitState({ totalCents, people, tipPercent }) {
  const shares = splitBill({ totalCents, people, tipPercent });
  return {
    totalCents,
    people,
    tipPercent,
    grandTotalCents: grandTotalCents(totalCents, tipPercent),
    shares,
  };
}
