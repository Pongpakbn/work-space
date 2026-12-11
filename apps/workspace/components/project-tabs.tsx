'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { sectionId } from '@/lib/sections';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@pongpakbn/ui';

type TabId = 'status' | 'maintain';

/**
 * The project page's two tabs: Status (is it up, when was it deployed, is it behind) and Maintain (how to start on it and
 * keep it running). A link to a section (#commands from the search, a menu link, a pasted URL) opens the tab that holds it
 * and scrolls there, so every section stays addressable even though only one tab is mounted at a time.
 */
export function ProjectTabs({ status, maintain, statusTitles, maintainTitles }: { status: ReactNode; maintain: ReactNode; statusTitles: string[]; maintainTitles: string[] }) {
  const statusIds = useMemo(() => statusTitles.map(sectionId), [statusTitles]);
  const maintainIds = useMemo(() => maintainTitles.map(sectionId), [maintainTitles]);
  const [tab, setTab] = useState<TabId>('status');

  useEffect(() => {
    let scrollTimer: number | undefined;
    const follow = () => {
      const id = window.location.hash.slice(1);
      if (!id) return;
      const target: TabId | null = maintainIds.includes(id) ? 'maintain' : statusIds.includes(id) ? 'status' : null;
      if (!target) return;
      setTab(target);
      // The tab's content mounts on the next render; scroll once it is there.
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView?.(), 60);
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => {
      window.removeEventListener('hashchange', follow);
      // A pending scroll must not outlive the page: it used to fire after a test file's jsdom was torn
      // down ("document is not defined", an occasional CI failure).
      window.clearTimeout(scrollTimer);
    };
  }, [statusIds, maintainIds]);

  const titles = tab === 'status' ? statusTitles : maintainTitles;
  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)} className="gap-y-stack-lg xl:grid xl:grid-cols-[minmax(0,1fr)_12.5rem] xl:gap-x-stack-xl">
      <TabsList aria-label="Project" className="xl:col-start-1">
        <TabsTrigger value="status">Status</TabsTrigger>
        <TabsTrigger value="maintain">Maintain</TabsTrigger>
      </TabsList>
      {/* Jump pills on small screens; a sticky right rail on xl, like a docs page. */}
      {titles.length > 0 && (
        <nav aria-label="On this page" className="xl:sticky xl:top-stack-lg xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-start">
          <p aria-hidden="true" className="m-0 mb-stack-xs hidden text-label-sm text-text-secondary xl:block">On this page</p>
          <ul className="m-0 flex list-none flex-wrap gap-inline-xs p-0 text-body-sm xl:flex-col xl:gap-[2px] xl:border-s xl:border-border-subtle">
            {titles.map((s) => (
              <li key={s}>
                <a
                  className="wds-focus-ring inline-block rounded-pill border border-border-subtle bg-surface-card px-inset-sm py-[2px] text-text-secondary hover:bg-background-subtle hover:text-text-primary xl:block xl:rounded-none xl:border-0 xl:bg-transparent xl:px-inset-md"
                  href={`#${sectionId(s)}`}
                >
                  {s}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <TabsContent value="status" className="flex flex-col gap-stack-lg xl:col-start-1">{status}</TabsContent>
      <TabsContent value="maintain" className="flex flex-col gap-stack-lg xl:col-start-1">{maintain}</TabsContent>
    </Tabs>
  );
}
