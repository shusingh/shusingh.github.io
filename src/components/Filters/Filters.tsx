import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react';

import { useEarlyValue } from '@/lib/early';

import styles from './Filters.module.css';

interface SearchFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  /** Lets the page return focus here, for example after "Clear filters" removes the button that had it. */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Called on Enter and when focus leaves the field, so a debounced value can be written at once. */
  onCommit?: () => void;
}

export function SearchField({ label, placeholder, value, onChange, inputRef, onCommit }: SearchFieldProps) {
  const id = useId();
  const own = useRef<HTMLInputElement>(null);
  const input = inputRef ?? own;
  useEarlyValue(input, label, value, onChange);
  return (
    <div className={styles.search} data-search-field="">
      <label htmlFor={id} className="visually-hidden">
        {label}
      </label>
      <svg className={styles.icon} viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="9" cy="9" r="5.6" />
        <path d="m13.2 13.2 3.6 3.6" />
      </svg>
      <input
        ref={input}
        id={id}
        type="search"
        className={styles.input}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) onCommit?.();
        }}
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
      />
      {value ? (
        <button
          type="button"
          className={styles.clear}
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          Clear<span className="visually-hidden"> the search</span>
        </button>
      ) : null}
    </div>
  );
}

interface ChipsProps {
  /** Shown before the chips, and the group's accessible name. */
  label: string;
  options: { value: string; label: string; count?: number }[];
  value: string;
  onChange: (v: string) => void;
}

/** A labelled row of single-choice filters; choosing the active one again clears it. */
export function Chips({ label, options, value, onChange }: ChipsProps) {
  const id = useId();
  const row = useRef<HTMLDivElement>(null);

  // On a phone the row scrolls sideways; bring the chosen chip into view when the page opens with one set.
  useEffect(() => {
    const el = row.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const pressed = el.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!pressed) return;
    const box = el.getBoundingClientRect();
    const chip = pressed.getBoundingClientRect();
    if (chip.left >= box.left && chip.right <= box.right) return;
    el.scrollLeft += chip.left - box.left - (box.width - chip.width) / 2;
  }, [value]);

  return (
    <div className={styles.group} role="group" aria-labelledby={id}>
      <span id={id} className={styles.groupLabel}>
        {label}
      </span>
      <div ref={row} className={styles.chips}>
        {options.map((o) => {
          // An option that would leave nothing stays focusable (aria-disabled rather than disabled), so the row,
          // which scrolls sideways on a phone, can still be reached and scrolled from the keyboard.
          const empty = o.count === 0 && value !== o.value;
          return (
            <button
              key={o.value || 'all'}
              type="button"
              className={styles.chip}
              aria-pressed={value === o.value}
              aria-disabled={empty || undefined}
              onClick={() => {
                if (!empty) onChange(value === o.value ? '' : o.value);
              }}
            >
              {o.label}
              {o.count !== undefined ? <span className={styles.count}>{o.count}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface SelectProps {
  /** Shown before the control, and its accessible name. */
  label: string;
  /** The first option, which clears the choice ("Any technology"). */
  anyLabel: string;
  options: { value: string; label: string; count?: number }[];
  value: string;
  onChange: (v: string) => void;
}

/** A labelled native select laid out like a row of chips, for a single choice from a list too long for chips. */
export function Select({ label, anyLabel, options, value, onChange }: SelectProps) {
  const id = useId();
  const select = useRef<HTMLSelectElement>(null);
  useEarlyValue(select, label, value, onChange);
  return (
    <div className={styles.group}>
      <label htmlFor={id} className={styles.groupLabel}>
        {label}
      </label>
      <div className={styles.selectWrap}>
        <select ref={select} id={id} className={styles.select} value={value} onChange={(e) => onChange(e.target.value)} data-active={value ? 'true' : undefined}>
          <option value="">{anyLabel}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.count === 0 && value !== o.value}>
              {o.count !== undefined ? `${o.label} (${o.count})` : o.label}
            </option>
          ))}
        </select>
        <svg className={styles.chevron} viewBox="0 0 12 12" aria-hidden="true">
          <path d="m3 4.5 3 3 3-3" />
        </svg>
      </div>
    </div>
  );
}

/** Keep search and result counts available when the secondary filters are folded away. */
export function FilterPanel({ children, active }: { children: ReactNode; active: number }) {
  const panel = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={styles.toggle} aria-controls={panel} aria-expanded={open} onClick={() => setOpen(!open)}>
        Filters{active ? ` (${active})` : ''}
        <span aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      <div id={panel} className={styles.panel} data-filter-panel="">{children}</div>
    </>
  );
}
