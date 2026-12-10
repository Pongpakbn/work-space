'use client';
// CommandPalette — contract: docs/architecture/05 §CommandPalette. Search a list the product already holds (pages, projects,
// commands, settings) and jump to one result from the keyboard. A Modal with an ARIA 1.2 combobox: focus stays in the input,
// the arrow keys move the highlighted result, Enter chooses it, Esc closes. Opens from Ctrl or Cmd + K.
// The matching is local and synchronous; for server-side search use Combobox with onSearch.
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { SearchIcon } from '@pongpakbn/icons';
import { cn } from '../lib/cn.js';
import { format, useWdsI18n } from '../i18n/provider.js';
import { Input } from './input.js';
import { Kbd } from './kbd.js';
import { Modal, ModalContent, ModalDescription, ModalTitle } from './dialog.js';

export interface CommandPaletteItem {
  id: string;
  /** What the result is called. */
  label: string;
  /** Results are grouped under this heading, in the order of `groupOrder` (then first appearance). */
  group?: string;
  /** Shown after the label, truncated. Also matched. */
  description?: string;
  /** Extra words that match but are not shown. */
  keywords?: string;
  /** Language of the label when it differs from the page (for screen readers and font choice). */
  lang?: string;
  /** Shown at the end of the row, e.g. an "opens outside" icon. */
  trailing?: ReactNode;
}

const norm = (s: string) => s.normalize('NFC').toLocaleLowerCase();

/**
 * Every word of the query must appear in the label, description, keywords or group. Results come grouped (in `groupOrder`,
 * then by first appearance); inside a group a label match comes before a match only in the rest. An empty query matches nothing:
 * the palette starts empty and fills as the user types.
 */
export function filterCommands<T extends CommandPaletteItem>(items: T[], query: string, { groupOrder = [], limit = 24 }: { groupOrder?: string[]; limit?: number } = {}): T[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const seen: string[] = [];
  const rank = (group = '') => {
    const i = groupOrder.indexOf(group);
    if (i >= 0) return i;
    if (!seen.includes(group)) seen.push(group);
    return groupOrder.length + seen.indexOf(group);
  };
  const scored: { item: T; score: number }[] = [];
  for (const item of items) {
    const label = norm(item.label);
    const rest = norm(`${item.group ?? ''} ${item.description ?? ''} ${item.keywords ?? ''}`);
    if (!words.every((w) => label.includes(w) || rest.includes(w))) continue;
    const quality = words.every((w) => label.startsWith(w) || label.includes(` ${w}`)) ? 0 : words.every((w) => label.includes(w)) ? 1 : 2;
    scored.push({ item, score: rank(item.group) * 10 + quality });
  }
  return scored.sort((a, b) => a.score - b.score || a.item.label.localeCompare(b.item.label)).slice(0, limit).map((s) => s.item);
}

export interface CommandPaletteProps<T extends CommandPaletteItem = CommandPaletteItem> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: T[];
  /** Called with the chosen item; the palette closes itself afterwards. */
  onSelect: (item: T) => void;
  /** Accessible name of the dialog and the search field (default: localized "Search"). */
  label?: string;
  placeholder?: string;
  /** Order of the group headings. Groups not listed follow in order of first appearance. */
  groupOrder?: string[];
  /** Most results shown (default 24). */
  limit?: number;
  /** Replace the built-in matching, e.g. to rank by your own score. Must return items of `items`. */
  filter?: (items: T[], query: string) => T[];
  /** Ctrl or Cmd + K toggles the palette (default true). Turn it off when the product owns the shortcut. */
  shortcut?: boolean;
}

export function CommandPalette<T extends CommandPaletteItem = CommandPaletteItem>({ open, onOpenChange, items, onSelect, label, placeholder, groupOrder, limit, filter, shortcut = true }: CommandPaletteProps<T>) {
  const { t } = useWdsI18n();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const composing = useRef(false);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const name = label ?? t.search;
  const results = useMemo(() => (filter ? filter(items, query) : filterCommands(items, query, { groupOrder, limit })), [filter, items, query, groupOrder, limit]);
  const activeIndex = results.length > 0 ? Math.min(active, results.length - 1) : -1;

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActive(0);
    }
  }, [open]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.shiftKey) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); onOpenChange(!open); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut, open, onOpenChange]);

  // Keep the highlighted result in view while the arrow keys move through a long list.
  useEffect(() => {
    if (activeIndex >= 0) document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeIndex, listId]);

  const close = () => { onOpenChange(false); setQuery(''); setActive(0); };
  const choose = (item: T | undefined) => { if (!item) return; close(); onSelect(item); };
  const move = (delta: number) => setActive((a) => Math.min(Math.max(Math.min(a, Math.max(results.length - 1, 0)) + delta, 0), Math.max(results.length - 1, 0)));

  let lastGroup: string | undefined;
  const empty = Boolean(query.trim() && results.length === 0);
  return (
    <Modal open={open} onOpenChange={(o) => (o ? onOpenChange(true) : close())}>
      <ModalContent size="md" className="gap-stack-sm" hideCloseButton onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}>
        <ModalTitle className="sr-only">{name}</ModalTitle>
        <ModalDescription className="sr-only">{t.commandPaletteHint}</ModalDescription>
        <Input
          ref={inputRef}
          role="combobox"
          aria-label={name}
          aria-expanded={results.length > 0}
          aria-controls={results.length > 0 ? listId : undefined}
          aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={placeholder ?? t.searchPlaceholder}
          prefix={<SearchIcon size="sm" aria-hidden="true" />}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0); }}
          onCompositionStart={() => { composing.current = true; }}
          onCompositionEnd={() => { composing.current = false; }}
          onKeyDown={(e) => {
            if (composing.current || e.nativeEvent.isComposing) return;
            if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
            else if (e.key === 'Enter') { e.preventDefault(); choose(activeIndex >= 0 ? results[activeIndex] : undefined); }
          }}
        />
        {/* The listbox exists only while there are results: a listbox must contain options, so the empty message sits outside it. */}
        {results.length > 0 && (
        <div id={listId} role="listbox" aria-label={t.results} className="flex max-h-[20rem] flex-col overflow-y-auto">
          {results.map((item, i) => {
            const heading = item.group && item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <div key={item.id} role="presentation">
                {heading && <p role="presentation" className="px-inline-md pb-stack-xs pt-stack-sm text-label-sm text-text-secondary">{heading}</p>}
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === activeIndex}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(item)}
                  className={cn('flex cursor-pointer items-baseline gap-inline-sm rounded-control-md px-inline-md py-inset-xs text-body-md', 'aria-selected:bg-interactive-selected aria-selected:text-interactive-selected-foreground')}
                >
                  <span lang={item.lang} className="text-label-md">{item.label}</span>
                  {item.description && <span className="min-w-0 flex-1 truncate text-body-sm text-text-secondary">{item.description}</span>}
                  {item.trailing && <span className="ms-auto shrink-0">{item.trailing}</span>}
                </div>
              </div>
            );
          })}
        </div>
        )}
        <p role="status" className={empty ? 'm-0 px-inline-md py-inset-sm text-body-md text-text-secondary' : 'sr-only'}>
          {empty ? format(t.noResultsFor, { query: query.trim() }) : results.length > 0 ? format(t.resultsCount, { count: results.length }) : ''}
        </p>
      </ModalContent>
    </Modal>
  );
}

/** A search-field-shaped button that opens the palette and shows the shortcut. Place it in a header. */
export function CommandPaletteTrigger({ onClick, label, className }: { onClick: () => void; label?: string; className?: string }) {
  const { t } = useWdsI18n();
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('wds-focus-ring flex h-control-md w-full items-center gap-inline-sm rounded-control-md border border-control-border bg-control-background px-inline-md text-body-md text-text-secondary hover:border-control-border-hover', className)}
    >
      <SearchIcon size="sm" aria-hidden="true" />
      <span className="flex-1 truncate text-start">{label ?? t.searchPlaceholder}</span>
      <Kbd>Ctrl K</Kbd>
    </button>
  );
}
