import { useMemo, useState, useEffect, useRef } from "react";
import {
  MAX_PEOPLE,
  formatCents,
  parseDollarsToCents,
  splitState,
} from "./lib/split.js";

const TIPS = [10, 15, 18, 20];
const TONES = [
  { rim: "#2f5d50", food: "#d9a441" },
  { rim: "#b8492a", food: "#e0b55a" },
  { rim: "#b07d2b", food: "#3f6f5c" },
  { rim: "#4a6d8a", food: "#d9a441" },
  { rim: "#7a4a6b", food: "#d9a441" },
  { rim: "#3f7f6a", food: "#c9763f" },
];

// F3 fix: track plate visibility for tear-in animation
// Animation only triggers when total changes, not on every keystroke
function usePlateAnimation(state, totalText) {
  const [animatingPlates, setAnimatingPlates] = useState([]);
  const prevStateRef = useRef(null);
  const prevTotalCentsRef = useRef(null);

  if (!state) {
    setAnimatingPlates([]);
    return [];
  }

  // Check if this is a new plate arrangement (total or people changed)
  const currentKey = `${state.grandTotalCents}-${state.people}`;
  const prevKey = prevStateRef.current;
  // Use the actual total cents from state, not raw text input which changes on every keystroke
  const totalChanged = state.grandTotalCents !== prevTotalCentsRef.current;

  // Only animate if plates are new or total actually changed (not on every keystroke)
  if (prevKey !== currentKey || totalChanged) {
    const plateKeys = state.shares.map((_, i) => i);
    setAnimatingPlates(plateKeys);
    prevStateRef.current = currentKey;
    prevTotalCentsRef.current = state.grandTotalCents;
  }

  // Return plates with animation state
  return animatingPlates.map((key) => ({
    key,
    animating: true,
  }));
}

function PlateMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      {/* F3 fix: more hand-drawn style with irregular rim */}
      <path
        d="M20 8 C28 12, 32 22, 32 28 C32 36, 28 40, 20 40 C12 40, 8 36, 8 28 C8 22, 12 12, 20 8 Z"
        fill="#f4ede1"
      />
      <path
        d="M18 9 C24 13, 28 22, 28 28 C28 34, 24 39, 18 39 C12 39, 8 34, 8 28 C8 22, 12 13, 18 9 Z"
        fill="none"
        stroke="#2f5d50"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="22" r="9" fill="#b8492a" />
    </svg>
  );
}

function PlateArt({ tone, index }) {
  const motif = ["leaf", "wave", "star"][index % 3];
  return (
    <svg className="plate-svg" viewBox="0 0 120 120" aria-hidden="true">
      {/* F3 fix: hand-drawn plate with irregular rim */}
      <path
        d="M 15 70 C 18 42, 38 25, 60 25 C 82 25, 102 42, 105 70 C 102 98, 82 115, 60 115 C 38 115, 18 98, 15 70 Z"
        fill="#f4ede1"
      />
      <path
        d="M 12 67 C 18 40, 36 25, 60 25 C 84 25, 102 40, 108 67 C 102 95, 84 110, 60 110 C 36 110, 18 95, 12 67 Z"
        fill="none"
        stroke={tone.rim}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      {/* F4 fix: centered highlighting ellipse */}
      <ellipse cx="60" cy="65" rx="38" ry="28" fill="rgba(30, 42, 36, 0.08)" />
      {/* F4 fix: centered inner rim */}
      <path
        d="M 25 65 C 30 45, 45 35, 60 35 C 75 35, 90 45, 95 65 C 90 85, 75 95, 60 95 C 45 95, 30 85, 25 65 Z"
        fill="none"
        stroke="#e2d6c2"
        strokeWidth="2"
      />
      {/* Motifs centered on plate */}
      {motif === "leaf" && (
        <path
          d="M 60 52 C 52 50, 52 42, 61 40 C 70 42, 70 50, 61 52 Z"
          fill={tone.food}
          opacity="0.95"
        />
      )}
      {motif === "wave" && (
        <path
          d="M 44 52 q 6 -7 12 0 t 12 0 t 12 0"
          fill="none"
          stroke={tone.food}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {motif === "star" && (
        <path
          d="M 60 46 l 3 7 8 1 -6 6 1 8 -7 -4 -7 4 1 -8 -6 -6 8 -1 Z"
          fill={tone.food}
          opacity="0.95"
        />
      )}
    </svg>
  );
}

function PlateCard({ index, share, total, tone, name }) {
  const width = total === 0 ? 0 : (share / total) * 100;
  return (
    <article className="plate-card" style={{ "--i": index }}>
      <div className="plate-art">
        <PlateArt tone={tone} index={index} />
      </div>
      <div className="plate-meta">
        <span className="plate-index">{name}</span>
        <span className="plate-share">{formatCents(share)}</span>
        <span
          className="plate-bar"
          role="img"
          aria-label={`Share of the bill: ${total ? Math.round((share / total) * 100) : 0}%`}
          title={
            total
              ? `${Math.round((share / total) * 100)}% of the bill`
              : "Share of the bill"
          }
        >
          {share > 0 && (
            <span style={{ width: `${width}%`, background: tone.rim }} />
          )}
        </span>
      </div>
    </article>
  );
}

export default function App() {
  const [totalText, setTotalText] = useState("142.00");
  const [people, setPeople] = useState(3);
  const [tipPercent, setTipPercent] = useState(18);
  const [customTip, setCustomTip] = useState(false);
  const [customText, setCustomText] = useState("");
  const [copied, setCopied] = useState(false);

  const copySummary = async () => {
    if (!summary) return;
    const done = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    };
    try {
      await navigator.clipboard.writeText(summary);
      done();
    } catch {
      const area = document.createElement("textarea");
      area.value = summary;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      if (ok) done();
    }
  };

  const parsed = useMemo(() => {
    try {
      return { cents: parseDollarsToCents(totalText), error: "" };
    } catch (error) {
      return { cents: null, error: error.message };
    }
  }, [totalText]);

  const customNumber = customText.trim() === "" ? NaN : Number(customText);
  const customValid =
    Number.isFinite(customNumber) && customNumber >= 0 && customNumber <= 100;
  const tip = customTip ? (customValid ? customNumber : NaN) : tipPercent;

  const calculation = useMemo(() => {
    if (parsed.cents === null) return { state: null, error: parsed.error };
    if (customTip && !customValid)
      return { state: null, error: "Use a tip from 0 to 100." };
    try {
      return {
        state: splitState({
          totalCents: parsed.cents,
          people,
          tipPercent: tip,
        }),
        error: "",
      };
    } catch (error) {
      return {
        state: null,
        error:
          error instanceof Error
            ? error.message
            : "That total cannot be split.",
      };
    }
  }, [parsed.cents, parsed.error, people, customTip, customValid, tip]);

  const state = calculation.state;
  const totalProblem =
    parsed.cents === null
      ? parsed.error
      : calculation.error && !(customTip && !customValid)
        ? calculation.error
        : "";
  const tipProblem =
    customTip && !customValid ? "Use a tip from 0 to 100." : "";
  const problem = totalProblem || tipProblem;
  const emptyMessage = totalProblem
    ? "Fix the total to see the plates."
    : tipProblem
      ? "Fix the tip to see the plates."
      : "Check the inputs to see the plates.";

  const subtotal = state ? state.totalCents : null;
  const tipCents = state ? state.grandTotalCents - state.totalCents : null;
  const money = (cents) => (cents === null ? "—" : formatCents(cents));
  const shownTip = customTip ? (customValid ? tip : null) : tipPercent;
  const summary = state
    ? `Plate — ${people} ${people === 1 ? "person" : "people"}\n${formatCents(state.totalCents)} + ${tip}% tip = ${formatCents(state.grandTotalCents)}\n${state.shares.map((share, index) => `${index === 0 ? "You" : `Guest ${index}`} ${formatCents(share)}`).join("\n")}`
    : "";

  const changeTotal = (event) => setTotalText(event.target.value);
  const formatTotal = () => {
    if (parsed.cents === null) return;
    setTotalText(formatCents(parsed.cents).replace("$", ""));
  };
  const changePeople = (delta) =>
    setPeople((current) => Math.min(MAX_PEOPLE, Math.max(1, current + delta)));
  const chooseTip = (value) => {
    setCustomTip(false);
    setTipPercent(value);
    setCustomText("");
  };
  const changeCustom = (event) => {
    setCustomText(event.target.value);
    setCustomTip(true);
  };

  return (
    <div className="page">
      <header className="topbar">
        <h1 className="brand">
          <PlateMark />
          <span>Plate</span>
        </h1>
        <p className="tagline">Split the bill, keep the cent.</p>
      </header>

      <main className="layout">
        <section className="controls" aria-label="Bill details">
          <div className="field">
            <label className="label" htmlFor="total">
              The bill
            </label>
            <div className="money">
              <span className="money-sign" aria-hidden="true">
                $
              </span>
              <input
                id="total"
                className="money-input"
                inputMode="decimal"
                autoComplete="off"
                value={totalText}
                onChange={changeTotal}
                onBlur={formatTotal}
                aria-invalid={Boolean(totalProblem)}
                aria-describedby="total-hint"
              />
            </div>
            <p className="hint" id="total-hint">
              {totalProblem ? (
                <span className="error">{totalProblem}</span>
              ) : (
                "Before tip, in dollars."
              )}
            </p>
          </div>

          <div className="field row">
            <div>
              <span className="label">People</span>
              <p className="hint">Everyone at the table.</p>
            </div>
            <div className="stepper">
              <button
                type="button"
                onClick={() => changePeople(-1)}
                disabled={people <= 1}
                aria-label="One fewer person"
              >
                −
              </button>
              <span className="stepper-value" aria-live="polite">
                {people}
              </span>
              <button
                type="button"
                onClick={() => changePeople(1)}
                disabled={people >= MAX_PEOPLE}
                aria-label="One more person"
              >
                +
              </button>
            </div>
          </div>

          <div className="field">
            <span className="label">Tip</span>
            <div className="tips">
              {TIPS.map((value) => (
                <button
                  key={value}
                  type="button"
                  className={
                    !customTip && tipPercent === value
                      ? "chip is-selected"
                      : "chip"
                  }
                  onClick={() => chooseTip(value)}
                >
                  {value}%
                </button>
              ))}
              <label
                className={
                  customTip
                    ? `chip chip-custom${tipProblem ? " is-invalid" : " is-selected"}`
                    : "chip chip-custom"
                }
              >
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  inputMode="decimal"
                  placeholder="Custom"
                  value={customText}
                  onChange={changeCustom}
                  aria-label="Custom tip percent"
                  aria-invalid={Boolean(tipProblem)}
                />
                <span>%</span>
              </label>
            </div>
            {tipProblem ? (
              <p className="hint error tip-error">{tipProblem}</p>
            ) : null}
          </div>

          <div className="breakdown">
            <div className="breakdown-row">
              <span>Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>
            <div className="breakdown-row">
              <span>Tip {shownTip === null ? "—" : `${shownTip}%`}</span>
              <span>{money(tipCents)}</span>
            </div>
            <div className="breakdown-grand">
              <span>Total</span>
              <span>{money(state ? state.grandTotalCents : null)}</span>
            </div>
          </div>
        </section>

        <section className="plates" aria-label="Plates">
          <div className="plates-head">
            <h2>
              {state
                ? `${state.people} ${state.people === 1 ? "plate" : "plates"}`
                : "Plates"}
            </h2>
            <span aria-live="polite">
              {state
                ? `${formatCents(state.grandTotalCents)} · to the cent`
                : problem
                  ? "Check the inputs"
                  : "Enter a total to begin"}
            </span>
            <button
              type="button"
              className="copy"
              onClick={copySummary}
              disabled={!state}
              aria-label={
                copied
                  ? "Summary copied"
                  : "Copy a per-person summary to the clipboard"
              }
            >
              {copied ? "Copied" : "Copy summary"}
            </button>
          </div>

          {state ? (
            <div
              className="plate-grid"
              key={state.people + "-" + state.grandTotalCents}
            >
              {state.shares.map((share, index) => (
                <PlateCard
                  key={index}
                  index={index}
                  name={index === 0 ? "You" : `Guest ${index}`}
                  share={share}
                  total={state.grandTotalCents}
                  tone={TONES[index % TONES.length]}
                />
              ))}
            </div>
          ) : (
            <div className="empty">
              <p>{emptyMessage}</p>
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <span>
          Everything stays in this browser. The page charges nothing and sends
          no data.
        </span>
        <span>Plate keeps the arithmetic honest.</span>
      </footer>
    </div>
  );
}
