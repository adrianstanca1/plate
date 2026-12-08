# Plate

A bill splitter that breaks a bill into per-person plates. Enter the total, the number of people and a tip, and each plate shows one share. The shares always add to the grand total exactly, cent included.

## Run it

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:4173.

## Test it

```bash
npm test
```

The tests cover the arithmetic: a known answer, the single-cent case, the remainder spread across plates, a range of totals and tip rates, the limits, and the input parsing.

## What it is

A single client-side page. It uses React and Vite, keeps no backend, saves nothing and charges nothing. The only arithmetic lives in `src/lib/split.js`, as pure functions over integer cents, which is why the rules can be tested without a screen.

## What it is not

No item-level splitting, no accounts, no currency other than US dollars, no history. It is a prototype, not a payment app.