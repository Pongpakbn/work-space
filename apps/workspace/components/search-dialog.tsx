'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLinkIcon, SearchIcon } from '@pongpakbn/icons';
import { Input, Kbd, Modal, ModalContent, ModalDescription, ModalTitle } from '@pongpakbn/ui';
import { search, type SearchEntry } from '@/lib/search';

/**
 * Search over projects, pages, commands, env var names, notes and docs. Opens from the header button or Ctrl or Cmd + K.
 * An ARIA 1.2 combobox: focus stays in the input, the arrow keys move the highlighted result, Enter opens it.
 */
export function SearchDialog({ index }: { index: SearchEntry[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => search(index, query), [index, query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const close = () => { setOpen(false); setQuery(''); setActive(0); };
  const choose = (entry: SearchEntry | undefined) => {
    if (!entry) return;
    close();
    if (entry.external) { window.open(entry.href, '_blank', 'noopener,noreferrer'); return; }
    const url = new URL(entry.href, window.location.origin);
    // A section of the page we are already on: set the hash so the project page opens the tab that holds it.
    if (url.pathname === window.location.pathname && url.hash) window.location.hash = url.hash;
    else router.push(entry.href);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); choose(results[active]); }
  };

  let lastGroup = '';
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="wds-focus-ring flex h-control-md w-full max-w-[24rem] items-center gap-inline-sm rounded-control-md border border-control-border bg-control-background px-inline-md text-body-md text-text-secondary hover:border-control-border-hover"
      >
        <SearchIcon size="sm" aria-hidden="true" />
        <span className="flex-1 truncate text-start">Search projects, pages, commands</span>
        <Kbd>Ctrl K</Kbd>
      </button>

      <Modal open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <ModalContent size="md" className="gap-stack-sm" hideCloseButton onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}>
          <ModalTitle className="sr-only">Search</ModalTitle>
          <ModalDescription className="sr-only">Type to search; use the arrow keys to move through the results and Enter to open one.</ModalDescription>
          <Input
            ref={inputRef}
            role="combobox"
            aria-label="Search the Workspace"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            placeholder="Project, page, command, environment variable, doc"
            prefix={<SearchIcon size="sm" aria-hidden="true" />}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            onKeyDown={onKeyDown}
          />
          <div id={listId} role="listbox" aria-label="Results" className="flex max-h-[20rem] flex-col overflow-y-auto">
            {results.map((entry, i) => {
              const header = entry.group !== lastGroup ? entry.group : null;
              lastGroup = entry.group;
              return (
                <div key={entry.id} role="presentation">
                  {header && <p role="presentation" className="px-inline-md pb-stack-xs pt-stack-sm text-label-sm text-text-secondary">{header}</p>}
                  <div
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(entry)}
                    className="flex cursor-pointer items-baseline gap-inline-sm rounded-control-md px-inline-md py-inset-xs text-body-md aria-selected:bg-interactive-selected"
                  >
                    <span lang={entry.lang} className="text-label-md text-text-primary">{entry.title}</span>
                    <span className="min-w-0 flex-1 truncate text-body-sm text-text-secondary">{entry.context}</span>
                    {entry.external && <ExternalLinkIcon size="sm" aria-label="opens outside the Workspace" />}
                  </div>
                </div>
              );
            })}
            {query.trim() && results.length === 0 && <p role="status" className="m-0 px-inline-md py-inset-sm text-body-md text-text-secondary">No results for "{query.trim()}"</p>}
          </div>
        </ModalContent>
      </Modal>
    </>
  );
}
