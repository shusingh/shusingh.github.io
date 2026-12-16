import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import styles from './FilterPicker.module.css';

interface Option {
  value: string;
  label: string;
  count: number;
}
interface Props {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  searchable?: boolean;
}

export function FilterPicker({ label, options, value, onChange, searchable }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const selected = options.find((o) => o.value === value)?.label ?? value;
  const matches = options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()));
  const active = matches[index];
  function show() {
    setQuery('');
    setIndex(
      Math.max(
        0,
        options.findIndex((o) => o.value === value)
      )
    );
    setOpen(true);
  }
  function close() {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }
  function choose(option: Option) {
    close();
    onChange(option.value);
  }

  useLayoutEffect(() => {
    if (!open) return;
    function position() {
      const rect = button.current!.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const below = top + (viewport?.height ?? window.innerHeight) - rect.bottom;
      const above = rect.top - top;
      const flip = below < (searchable ? 270 : 170) && above > below;
      const popup = panel.current!;
      popup.classList.toggle(styles.above, flip);
      popup.style.maxHeight = Math.min(searchable ? 334 : 170, Math.max(140, (flip ? above : below) - 18)) + 'px';
    }
    position();
    (field.current ?? list.current)?.focus({ preventScroll: true });
    window.addEventListener('resize', position);
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    return () => {
      window.removeEventListener('resize', position);
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
    };
  }, [open, searchable]);

  useLayoutEffect(() => {
    const box = list.current;
    const row = box?.children[index] as HTMLElement | undefined;
    if (!box || !row) return;
    const delta = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (delta < 0) box.scrollTop += delta;
    else if (delta + row.offsetHeight > box.clientHeight) box.scrollTop += delta + row.offsetHeight - box.clientHeight;
  }, [open, index, query]);

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  function navigate(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    const key = event.key;
    if (key === 'Escape') close();
    else if (key === 'Tab') {
      close();
      return;
    } else if (key === 'Enter' || (!searchable && key === ' ')) {
      if (active) choose(active);
    } else if ((key === 'ArrowDown' || key === 'ArrowUp') && matches.length) {
      setIndex((index + (key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
    } else return;
    event.preventDefault();
  }
  const activeId = active ? id + '-' + index : undefined;
  return (
    <div className={styles.picker} ref={root}>
      <button
        ref={button}
        className={styles.trigger}
        aria-label={label + ', ' + selected}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            show();
          }
        }}
      >
        <span>{selected}</span>
      </button>
      {open && (
        <div ref={panel} className={styles.panel} onKeyDown={navigate}>
          {searchable && (
            <label className={styles.find}>
              <svg
                width="17"
                height="17"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="5.8" />
                <path d="M12 12l6 6" />
              </svg>
              <input
                ref={field}
                autoComplete="off"
                role="combobox"
                aria-label="Find a topic"
                aria-expanded="true"
                aria-autocomplete="list"
                aria-controls={id}
                aria-activedescendant={activeId}
                placeholder="Find a topic"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setIndex(0);
                }}
              />
            </label>
          )}
          <div
            ref={list}
            id={id}
            className={styles.options}
            role="listbox"
            aria-label={label}
            tabIndex={-1}
            aria-activedescendant={searchable ? undefined : activeId}
          >
            {matches.map((option, i) => (
              <div
                key={option.value}
                id={id + '-' + i}
                role="option"
                aria-selected={option.value === value}
                className={styles.choice + (index === i ? ' ' + styles.active : '')}
                onPointerMove={(e) => {
                  if (e.pointerType === 'mouse') setIndex(i);
                }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(option)}
              >
                {option.label}
                <small>{option.count}</small>
              </div>
            ))}
          </div>
          {!matches.length && (
            <div className={styles.none} role="status">
              No matching topics
            </div>
          )}
        </div>
      )}
    </div>
  );
}
