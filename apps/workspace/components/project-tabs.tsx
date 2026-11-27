'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@pongpakbn/ui';

type TabId = 'status' | 'maintain';

/**
 * The project page's two tabs: Status (is it up, when was it deployed, is it behind) and Maintain (how to start on it and
 * keep it running). A link to a section (#commands from the search, a menu link, a pasted URL) opens the tab that holds it
 * and scrolls there, so every section stays addressable even though only one tab is mounted at a time.
 */
export function ProjectTabs({ status, maintain, statusIds, maintainIds }: { status: ReactNode; maintain: ReactNode; statusIds: string[]; maintainIds: string[] }) {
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

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)}>
      <TabsList aria-label="Project">
        <TabsTrigger value="status">Status</TabsTrigger>
        <TabsTrigger value="maintain">Maintain</TabsTrigger>
      </TabsList>
      <TabsContent value="status" className="flex flex-col gap-stack-lg">{status}</TabsContent>
      <TabsContent value="maintain" className="flex flex-col gap-stack-lg">{maintain}</TabsContent>
    </Tabs>
  );
}
