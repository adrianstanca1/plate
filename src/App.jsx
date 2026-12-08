import { useMemo, useState } from 'react';
import { MAX_PEOPLE, formatCents, parseDollarsToCents, splitState } from './lib/split.js';

const TIPS = [10, 15, 18, 20];
const TONES = [
  { rim: '#2f5d50', food: '#d9a441' },
  { rim: '#b8492a', food: '#e0b55a' },
  { rim: '#b07d2b', food: '#3f6f5c' },
  { rim: '#4a6d8a', food: '#d9a441' },
  { rim: '#7a4a6b', food: '#d9a441' },
  { rim: '#3f7f6a', food: '#c9763f' },
];

function PlateMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
      <circle cx="20" cy="21" r="16" fill="#f4ede1" />
      <circle cx="20" cy="21" r="16" fill="none" stroke="#2f5d50" strokeWidth="3" />
      <circle cx="20" cy="21" r="11" fill="none" stroke="#2f5d50" strokeWidth="2" />
      <path d="M20 13c-3.2 4-3.2 9 0 13 3.2-4 3.2-9 0-13z" fill="#b8492a" />
    </svg>
  );
}

function PlateArt({ tone }) {
  return (
    <svg className="plate-svg" viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="68" r="45" fill="#ece1cf" />
      <circle cx="60" cy="68" r="45" fill="none" stroke={tone.rim} strokeWidth="10" />
      <circle cx="60" cy="68" r="34" fill="#fffdf8" />
      <circle cx="60" cy="68" r="34" fill="none" stroke="#e2d6c2" strokeWidth="2" />
      <circle cx="60" cy="73" r="16" fill={tone.food} />
      <circle cx="52" cy="67" r="4.5" fill="#fffdf8" opacity=".85" />
      <circle cx="68" cy="77" r="3.5" fill="#fffdf8" opacity=".7" />
      <path
        d="M60 38c-6.4-7.4-14.6-4.2-14.6 3.6 0 6.4 8.4 8.2 14.6 1.8 6.2 6.4 14.6 5.6 14.6-1.8 0-7.8-8.2-11-14.6-3.6z"
        fill={tone.rim}
      />
      <path d="M43 101c6.5 4.5 27.5 4.5 34 0" fill="none" stroke={tone.rim} strokeWidth="3" strokeLinecap="round" opacity=".45" />
    </svg>
  );
}

function PlateCard({ index, share, total, tone }) {
  const width = total === 0 ? 0 : Math.max(2, (share / total) * 100);
  return (
    <article className="plate-card" style={{ '--i': index }}>
      <div className="plate-art">
        <PlateArt tone={tone} />
      </div>
      <div className="plate-meta">
        <span className="plate-index">Plate {index + 1}</span>
        <span className="plate-share">{formatCents(share)}</span>
        <span
          className="plate-bar"
          role="img"
          aria-label={`Share of the bill: ${total ? Math.round((share / total) * 100) : 0}%`}
          title={total ? `${Math.round((share / total) * 100)}% of the bill` : 'Share of the bill'}
        >
          <span style={{ width: `${width}%`, background: tone.rim }} />
        </span>
      </div>
    </article>
  );
}

export default function App() {
  const [totalText, setTotalText] = useState('142.00');
  const [people, setPeople] = useState(3);
  const [tipPercent, setTipPercent] = useState(18);
  const [customTip, setCustomTip] = useState(false);
  const [customText, setCustomText] = useState('');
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
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      if (ok) done();
    }
  };

  const parsed = useMemo(() => {
    try {
      return { cents: parseDollarsToCents(totalText), error: '' };
    } catch (error) {
      return { cents: null, error: error.message };
    }
  }, [totalText]);

  const customNumber = customText.trim() === '' ? NaN : Number(customText);
  const customValid = Number.isFinite(customNumber) && customNumber >= 0 && customNumber <= 100;
  const tip = customTip ? (customValid ? customNumber : NaN) : tipPercent;

  const calculation = useMemo(() => {
    if (parsed.cents === null) return { state: null, error: parsed.error };
    if (customTip && !customValid) return { state: null, error: 'Use a tip from 0 to 100.' };
    try {
      return { state: splitState({ totalCents: parsed.cents, people, tipPercent: tip }), error: '' };
    } catch (error) {
      return { state: null, error: error instanceof Error ? error.message : 'That total cannot be split.' };
    }
  }, [parsed.cents, parsed.error, people, customTip, customValid, tip]);

  const state = calculation.state;
  const totalProblem = parsed.cents === null
    ? parsed.error
    : calculation.error && !(customTip && !customValid)
      ? calculation.error
      : '';
  const tipProblem = customTip && !customValid ? 'Use a tip from 0 to 100.' : '';
  const problem = totalProblem || tipProblem;
  const emptyMessage = totalProblem
    ? 'Fix the total to see the plates.'
    : tipProblem
      ? 'Fix the tip to see the plates.'
      : 'Check the inputs to see the plates.';

  const subtotal = state ? state.totalCents : null;
  const tipCents = state ? state.grandTotalCents - state.totalCents : null;
  const money = (cents) => (cents === null ? '—' : formatCents(cents));
  const shownTip = customTip ? (customValid ? tip : null) : tipPercent;
  const summary = state
    ? `Plate — ${people} ${people === 1 ? 'person' : 'people'}\n${formatCents(state.totalCents)} + ${tip}% tip = ${formatCents(state.grandTotalCents)}\n${state.shares.map((share, index) => `${index + 1}. ${formatCents(share)}`).join('\n')}`
    : '';

  const changeTotal = (event) => setTotalText(event.target.value);
  const formatTotal = () => {
    if (parsed.cents === null) return;
    setTotalText(formatCents(parsed.cents).replace('$', ''));
  };
  const changePeople = (delta) => setPeople((current) => Math.min(MAX_PEOPLE, Math.max(1, current + delta)));
  const chooseTip = (value) => {
    setCustomTip(false);
    setTipPercent(value);
    setCustomText('');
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
              {totalProblem ? <span className="error">{totalProblem}</span> : 'Before tip, in dollars.'}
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
                  className={!customTip && tipPercent === value ? 'chip is-selected' : 'chip'}
                  onClick={() => chooseTip(value)}
                >
                  {value}%
                </button>
              ))}
              <label className={customTip ? `chip chip-custom${tipProblem ? ' is-invalid' : ' is-selected'}` : 'chip chip-custom'}>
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
            {tipProblem ? <p className="hint error tip-error">{tipProblem}</p> : null}
          </div>

          <div className="breakdown">
            <div className="breakdown-row">
              <span>Subtotal</span>
              <span>{money(subtotal)}</span>
            </div>
            <div className="breakdown-row">
              <span>Tip {shownTip === null ? '—' : `${shownTip}%`}</span>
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
            <h2>{state ? `${state.people} ${state.people === 1 ? 'plate' : 'plates'}` : 'Plates'}</h2>
            <span aria-live="polite">
              {state
                ? `${formatCents(state.grandTotalCents)} · to the cent`
                : problem
                  ? 'Check the inputs'
                  : 'Enter a total to begin'}
            </span>
            <button
              type="button"
              className="copy"
              onClick={copySummary}
              disabled={!state}
              aria-label={copied ? 'Summary copied' : 'Copy a per-person summary to the clipboard'}
            >
              {copied ? 'Copied' : 'Copy summary'}
            </button>
          </div>

          {state ? (
            <div className="plate-grid" key={`${state.people}-${state.grandTotalCents}`}>
              {state.shares.map((share, index) => (
                <PlateCard
                  key={index}
                  index={index}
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
        <span>Everything stays in this browser. The page charges nothing and sends no data.</span>
        <span>Plate keeps the arithmetic honest.</span>
      </footer>
    </div>
  );
}