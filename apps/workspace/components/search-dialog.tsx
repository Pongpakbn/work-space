'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLinkIcon } from '@pongpakbn/icons';
import { CommandPalette, CommandPaletteTrigger, type CommandPaletteItem } from '@pongpakbn/ui';
import { GROUP_ORDER, toItems, type SearchEntry } from '@/lib/search';

/** Search over projects, pages, commands, env var names, notes and docs: the design system's CommandPalette over our index. */
export function SearchDialog({ index: given }: { index?: SearchEntry[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // The index loads as its own chunk after the shell mounts, so it is not part of every page's payload.
  const [loaded, setLoaded] = useState<SearchEntry[]>([]);
  useEffect(() => {
    if (given) return;
    let live = true;
    import('@/lib/search-index').then((m) => { if (live) setLoaded(m.searchIndex); });
    return () => { live = false; };
  }, [given]);
  const index = given ?? loaded;
  const byId = useMemo(() => new Map(index.map((e) => [e.id, e])), [index]);
  const items = useMemo<CommandPaletteItem[]>(
    () => toItems(index).map((item) => (byId.get(item.id)?.external ? { ...item, trailing: <ExternalLinkIcon size="sm" label="Opens outside the Workspace" /> } : item)),
    [index, byId],
  );

  const choose = (item: CommandPaletteItem) => {
    const entry = byId.get(item.id);
    if (!entry) return;
    if (entry.external) { window.open(entry.href, '_blank', 'noopener,noreferrer'); return; }
    const url = new URL(entry.href, window.location.origin);
    // A section of the page we are already on: set the hash so the project page opens the tab that holds it.
    if (url.pathname === window.location.pathname && url.hash) window.location.hash = url.hash;
    else router.push(entry.href);
  };

  return (
    <>
      <CommandPaletteTrigger onClick={() => setOpen(true)} label="Search projects, pages, commands" className="max-w-[24rem]" />
      <CommandPalette
        open={open}
        onOpenChange={setOpen}
        items={items}
        groupOrder={GROUP_ORDER}
        onSelect={choose}
        label="Search the Workspace"
        placeholder="Project, page, command, environment variable, doc"
      />
    </>
  );
}
