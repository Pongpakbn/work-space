'use client';
// Combobox — contract: docs/architecture/05 §Combobox. Searchable dropdown for long lists.
// ARIA 1.2 "editable combobox with list autocomplete": the input keeps DOM focus, options are
// reached with aria-activedescendant. Single or multiple selection; static options filtered here,
// or `onSearch` for server-side options (filtering is then the caller's job).
// Thai: matching is NFC-normalised and case-folded, and Enter is ignored while an IME composition
// is active (otherwise confirming a Thai/Japanese candidate would also select an option).
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Popover as P } from 'radix-ui';
import { CheckIcon, ChevronDownIcon, XIcon } from '@pongpakbn/icons';
import { cn } from '../lib/cn.js';
import { format, useWdsI18n } from '../i18n/provider.js';
import { controlBox, useField } from './field.js';
import { Spinner } from './spinner.js';
import { Tag } from './tag.js';

export interface ComboboxOption {
  value: string;
  label: string;
  /** Secondary text, also searched. */
  description?: string;
  disabled?: boolean;
}

const heights = { sm: 'min-h-control-sm', md: 'min-h-control-md', lg: 'min-h-control-lg' } as const;

interface BaseProps {
  options: ComboboxOption[];
  placeholder?: string;
  size?: keyof typeof heights;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  'aria-label'?: string;
  /** Server-side search. Called (debounce it yourself) with the query; pass the new `options` and `loading`. Disables local filtering. */
  onSearch?: (query: string) => void;
  loading?: boolean;
  /** Message when nothing matches. */
  emptyText?: string;
}
export interface ComboboxSingleProps extends BaseProps {
  multiple?: false;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}
export interface ComboboxMultipleProps extends BaseProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}
export type ComboboxProps = ComboboxSingleProps | ComboboxMultipleProps;

const fold = (s: string) => s.normalize('NFC').toLocaleLowerCase();

export function Combobox(props: ComboboxProps) {
  const { options, placeholder, size = 'md', invalid, disabled, required, name, id, className, onSearch, loading, emptyText } = props;
  const field = useField();
  const { t } = useWdsI18n();
  const auto = useId();
  const inputId = id ?? field?.id ?? `combobox-${auto}`;
  const listId = `${inputId}-listbox`;
  const isInvalid = invalid ?? field?.invalid ?? false;
  const isDisabled = disabled ?? field?.disabled ?? false;

  const multiple = props.multiple === true;
  const [inner, setInner] = useState<string[]>(() => {
    const d = props.defaultValue;
    return multiple ? ((d as string[] | undefined) ?? []) : d ? [d as string] : [];
  });
  const controlled = props.value !== undefined;
  const selected: string[] = controlled ? (multiple ? (props.value as string[]) : props.value ? [props.value as string] : []) : inner;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const composing = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isOpen = open && !isDisabled;

  const byValue = useMemo(() => new Map(options.map((o) => [o.value, o])), [options]);
  // Labels of selected options that are not in the current (server) result set are remembered.
  const known = useRef(new Map<string, ComboboxOption>());
  useEffect(() => {
    for (const o of options) known.current.set(o.value, o);
    const keep = new Set([...selected, ...options.map((o) => o.value)]);
    for (const key of known.current.keys()) {
      if (!keep.has(key)) known.current.delete(key);
    }
  }, [options, selected]);
  const labelOf = (v: string) => (byValue.get(v) ?? known.current.get(v))?.label ?? v;

  const visible = useMemo(() => {
    if (onSearch || !query) return options;
    const q = fold(query);
    return options.filter((o) => fold(o.label).includes(q) || (o.description && fold(o.description).includes(q)));
  }, [options, query, onSearch]);

  const enabled = visible.filter((o) => !o.disabled);
  const activeValue = active && enabled.some((o) => o.value === active) ? active : (enabled[0]?.value ?? null);
  const activeIndex = activeValue ? visible.findIndex((o) => o.value === activeValue) : -1;

  const commit = (next: string[]) => {
    if (!controlled) setInner(next);
    if (multiple) (props as ComboboxMultipleProps).onValueChange?.(next);
    else (props as ComboboxSingleProps).onValueChange?.(next[0] ?? null);
  };

  const closeMenu = () => {
    setOpen(false);
    setEditing(false);
    setQuery('');
  };

  const choose = (value: string) => {
    if (multiple) {
      commit(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
      setQuery('');
      setEditing(false);
      onSearch?.('');
      inputRef.current?.focus();
    } else {
      commit([value]);
      closeMenu();
    }
  };

  const move = (delta: 1 | -1) => {
    if (!enabled.length) return;
    const i = enabled.findIndex((o) => o.value === activeValue);
    setActive(enabled[(i + delta + enabled.length) % enabled.length]!.value);
    setOpen(true);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (composing.current || e.nativeEvent.isComposing) return;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); move(1); break;
      case 'ArrowUp': e.preventDefault(); move(-1); break;
      case 'Enter':
        if (isOpen && activeValue) { e.preventDefault(); choose(activeValue); }
        break;
      case 'Escape':
        if (isOpen) { e.preventDefault(); closeMenu(); } else if (query) { setQuery(''); setEditing(false); onSearch?.(''); }
        break;
      case 'Backspace':
        if (multiple && !query && selected.length) commit(selected.slice(0, -1));
        break;
      case 'Tab': closeMenu(); break;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setActive(null);
      setEditing(false);
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      document.getElementById(`${listId}-opt-${activeIndex}`)?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [isOpen, activeIndex, listId]);

  // Single mode keeps showing the chosen label until the user starts typing.
  const shown = !multiple && selected[0] && !editing ? labelOf(selected[0]) : query;
  const clearable = !multiple && selected.length > 0 && !isDisabled && !required;

  return (
    <P.Root open={isOpen} onOpenChange={(o) => (o ? setOpen(true) : closeMenu())}>
      <P.Anchor asChild>
        <div
          data-slot="control"
          data-invalid={isInvalid}
          className={cn(controlBox, 'flex-wrap py-inset-xs ps-inline-md pe-inline-sm', heights[size], className)}
          onClick={() => inputRef.current?.focus()}
        >
          {multiple && selected.map((v) => (
            <Tag key={v} size="sm" onRemove={() => commit(selected.filter((x) => x !== v))} disabled={isDisabled}>{labelOf(v)}</Tag>
          ))}
          <input
            ref={inputRef}
            id={inputId}
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            aria-autocomplete="list"
            aria-activedescendant={isOpen && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
            aria-invalid={isInvalid || undefined}
            aria-describedby={field?.describedBy}
            aria-label={props['aria-label']}
            aria-required={required || undefined}
            autoComplete="off"
            disabled={isDisabled}
            value={shown}
            placeholder={multiple && selected.length ? undefined : (placeholder ?? t.searchPlaceholder)}
            onChange={(e) => { setEditing(true); setQuery(e.target.value); setOpen(true); onSearch?.(e.target.value); }}
            onFocus={(e) => { if (!multiple) e.currentTarget.select(); }}
            onClick={() => !isDisabled && setOpen(true)}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
            onKeyDown={onKeyDown}
            className="h-control-sm min-w-(--wds-size-control-lg) flex-1 bg-transparent text-body-md text-inherit outline-none placeholder:text-control-placeholder disabled:cursor-not-allowed"
          />
          {loading && <Spinner />}
          {clearable && (
            <button type="button" aria-label={t.clearSelection} onClick={(e) => { e.stopPropagation(); commit([]); setQuery(''); setEditing(false); inputRef.current?.focus(); }} className="wds-focus-ring flex shrink-0 items-center rounded-control-sm text-text-secondary hover:text-text-primary pointer-coarse:min-h-touch-target">
              <XIcon size="sm" />
            </button>
          )}
          <ChevronDownIcon size="sm" aria-hidden="true" className="shrink-0 text-text-secondary" />
          {name && selected.map((v) => <input key={v} type="hidden" name={name} value={v} />)}
          {/* Keep the live region mounted outside the portal so screen readers reliably announce initial results. */}
          <p role="status" className="sr-only">
            {isOpen ? (loading ? t.loading : visible.length ? format(t.resultsCount, { count: visible.length }) : (emptyText ?? t.noResults)) : ''}
          </p>
        </div>
      </P.Anchor>
      <P.Portal>
        <P.Content
          data-slot="combobox-content"
          role="presentation"
          sideOffset={4}
          collisionPadding={8}
          align="start"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => { if ((e.target as Node) && inputRef.current?.parentElement?.contains(e.target as Node)) e.preventDefault(); }}
          className="wds-anim-pop z-dropdown max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) overflow-y-auto rounded-container-sm border border-border-subtle bg-surface-overlay p-inset-xs text-text-primary shadow-overlay"
        >
          <ul id={listId} role="listbox" aria-multiselectable={multiple || undefined} aria-label={props['aria-label'] ?? t.results} className="m-0 list-none p-0">
            {visible.map((o, idx) => {
              const isSel = selected.includes(o.value);
              return (
                <li
                  key={o.value}
                  id={`${listId}-opt-${idx}`}
                  role="option"
                  aria-selected={isSel}
                  aria-disabled={o.disabled || undefined}
                  data-active={o.value === activeValue || undefined}
                  onMouseMove={() => !o.disabled && setActive(o.value)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => !o.disabled && choose(o.value)}
                  className="relative flex min-h-control-sm cursor-default select-none flex-col justify-center rounded-control-sm py-inset-xs ps-inline-md pe-inset-xl text-body-md pointer-coarse:min-h-touch-target data-active:bg-interactive-hover aria-selected:bg-interactive-selected aria-disabled:text-disabled-foreground"
                >
                  <span>{o.label}</span>
                  {o.description && <span className="text-body-sm text-text-secondary">{o.description}</span>}
                  {isSel && <CheckIcon size="sm" aria-hidden="true" className="absolute end-inline-sm" />}
                </li>
              );
            })}
          </ul>
          {!visible.length && !loading && <p className="px-inline-md py-inset-sm text-body-sm text-text-secondary">{emptyText ?? t.noResults}</p>}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
