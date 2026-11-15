'use client';
// Small radio-group control (APG radio pattern: one tab stop, arrow keys move + select).
import { useRef, type KeyboardEvent } from 'react';

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (i + d + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-pill border border-border-default bg-surface-card p-inset-xs">
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`wds-focus-ring h-control-sm rounded-pill px-inline-md text-label-md transition-colors duration-fast ${on ? 'bg-action-primary-default text-action-primary-foreground' : 'text-text-secondary hover:text-text-primary hover:bg-interactive-hover'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
