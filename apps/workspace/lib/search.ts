// Search over the registry data: projects, their pages, commands, env var names, docs and notes. Pure and
// client-side: the data is already in the site, so there is nothing to call.
import { SECTION, sectionId } from './sections';
import type { ProjectsData } from './types';

export type SearchGroup = 'Projects' | 'Pages' | 'Commands' | 'Environment variables' | 'Docs' | 'Notes';

export interface SearchEntry {
  id: string;
  group: SearchGroup;
  /** What the result is called. */
  title: string;
  /** Where it belongs, shown after the title. */
  context: string;
  /** Extra words that match but are not shown. */
  keywords: string;
  /** In the site ("/projects/x/#commands") or outside it (an app page, a repository file). */
  href: string;
  external: boolean;
  /** Language of the title when it is project-authored prose (a note), so it can be marked as such. */
  lang?: string;
}

const GROUP_ORDER: SearchGroup[] = ['Projects', 'Pages', 'Commands', 'Environment variables', 'Notes', 'Docs'];

export function buildIndex(data: ProjectsData): SearchEntry[] {
  const out: SearchEntry[] = [];
  for (const p of data.projects) {
    const base = `/projects/${p.id}/`;
    out.push({ id: `${p.id}:project`, group: 'Projects', title: p.name, context: p.description, keywords: p.project?.summary ?? '', href: base, external: false });
    for (const page of p.pages) {
      out.push({ id: `${p.id}:page:${page.id}`, group: 'Pages', title: page.title, context: `${p.name} ${page.path}`, keywords: '', href: new URL(page.path, p.links.app).href, external: true });
    }
    for (const c of p.project?.commands ?? []) {
      out.push({ id: `${p.id}:cmd:${c.name}`, group: 'Commands', title: `npm run ${c.name}`, context: p.name, keywords: c.command, href: `${base}#${sectionId(SECTION.commands)}`, external: false });
    }
    for (const v of p.project?.envVars ?? []) {
      out.push({ id: `${p.id}:env:${v.name}`, group: 'Environment variables', title: v.name, context: p.name, keywords: v.note ?? '', href: `${base}#${sectionId(SECTION.envVars)}`, external: false });
    }
    for (const n of p.project?.notes ?? []) {
      out.push({ id: `${p.id}:note:${n.title}`, group: 'Notes', title: n.title, context: p.name, keywords: n.text, href: `${base}#${sectionId(SECTION.notes)}`, external: false, lang: p.project?.lang });
    }
    for (const d of p.project?.docs ?? []) {
      out.push({ id: `${p.id}:doc:${d.path}`, group: 'Docs', title: d.title, context: `${p.name} ${d.path}`, keywords: '', href: d.url ?? `${base}#${sectionId(SECTION.docs)}`, external: Boolean(d.url) });
    }
  }
  return out;
}

const norm = (s: string) => s.normalize('NFC').toLocaleLowerCase();

/**
 * Every word of the query must appear in the title, context or keywords. Results come grouped in a fixed order, and within
 * a group a title match comes before a match only in the context or keywords.
 */
export function search(index: SearchEntry[], query: string, limit = 24): SearchEntry[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const scored: { entry: SearchEntry; score: number }[] = [];
  for (const entry of index) {
    const title = norm(entry.title);
    const rest = norm(`${entry.context} ${entry.keywords}`);
    if (!words.every((w) => title.includes(w) || rest.includes(w))) continue;
    const quality = words.every((w) => title.startsWith(w) || title.includes(` ${w}`)) ? 0 : words.every((w) => title.includes(w)) ? 1 : 2;
    const score = GROUP_ORDER.indexOf(entry.group) * 10 + quality;
    scored.push({ entry, score });
  }
  return scored.sort((a, b) => a.score - b.score || a.entry.title.localeCompare(b.entry.title)).slice(0, limit).map((s) => s.entry);
}
