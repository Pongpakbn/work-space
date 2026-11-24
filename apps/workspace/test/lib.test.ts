import { describe, expect, it } from 'vitest';
import { accentClass, accentIndex } from '@/lib/accent';
import { filterCommands } from '@pongpakbn/ui';
import { GROUP_ORDER, buildIndex, toItems } from '@/lib/search';
import { sample } from './fixtures';

describe('accent', () => {
  it('uses the slot a project chose (1 to 6) and ignores anything else', () => {
    expect(accentIndex('vaultessed', 4)).toBe(3);
    expect(accentIndex('vaultessed', 1)).toBe(0);
    expect(accentIndex('vaultessed', 6)).toBe(5);
    for (const bad of [0, 7, 2.5, -1, null, undefined]) expect(accentIndex('vaultessed', bad)).toBe(accentIndex('vaultessed'));
    expect(accentClass('x', 5)).toContain('chart-categorical-5');
  });

  it('is stable for an id and always one of the six chart tokens', () => {
    expect(accentIndex('vaultessed')).toBe(accentIndex('vaultessed'));
    for (const id of ['vaultessed', 'riphsa', 'a', 'sample-ledger', '']) {
      expect(accentIndex(id)).toBeGreaterThanOrEqual(0);
      expect(accentIndex(id)).toBeLessThan(6);
      expect(accentClass(id)).toMatch(/chart-categorical-[1-6]/);
    }
  });
});

describe('search', () => {
  const index = buildIndex(sample);
  // The matching is the design system's: the Workspace only supplies the index and the group order.
  const search = (_index: typeof index, query: string, limit?: number) => filterCommands(toItems(index), query, { groupOrder: GROUP_ORDER, limit });
  const titleOf = (e: { label: string }) => e.label;

  it('indexes projects, pages, commands, env vars, notes and docs, with the right destinations', () => {
    const byGroup = (g: string) => index.filter((e) => e.group === g);
    expect(byGroup('Projects').map((e) => e.href)).toEqual(['/projects/sample-ledger/', '/projects/sample-reader/']);
    expect(byGroup('Pages')[0]).toMatchObject({ title: 'Overview', href: 'https://ledger.example.dev/', external: true });
    expect(byGroup('Commands')[0]).toMatchObject({ title: 'npm run dev', href: '/projects/sample-ledger/#commands', external: false });
    expect(byGroup('Environment variables').map((e) => e.title)).toEqual(['DATABASE_URL', 'APP_TIMEZONE']);
    expect(byGroup('Notes')[0].href).toBe('/projects/sample-ledger/#know-before-you-touch-it');
    // Note titles are project-authored prose, so they carry the project's language; other entries do not.
    expect(byGroup('Notes')[0].lang).toBe('en-GB');
    expect(byGroup('Commands')[0].lang).toBeUndefined();
    expect(byGroup('Docs').find((e) => e.title === 'README.md')).toMatchObject({ external: true, href: 'https://github.com/example/ledger/blob/HEAD/README.md' });
    // A doc without a repository URL falls back to the docs section of the project page.
    expect(byGroup('Docs').find((e) => e.title === 'DEPLOY.md')).toMatchObject({ external: false, href: '/projects/sample-ledger/#docs-in-the-repository' });
  });

  it('matches every word, ignoring case, in the title, the context or the hidden keywords', () => {
    expect(search(index, 'ledger').map(titleOf)).toContain('Sample Ledger');
    expect(search(index, 'DATABASE').map(titleOf)).toContain('DATABASE_URL');
    expect(search(index, 'connection string').map(titleOf)).toEqual(['DATABASE_URL']);
    expect(search(index, 'ledger reports').map(titleOf)).toEqual(['Reports']);
    expect(search(index, 'zzz')).toEqual([]);
    expect(search(index, '   ')).toEqual([]);
  });

  it('keeps each group together, in a fixed order, with title matches first inside a group, and caps the list', () => {
    const results = search(index, 'sample');
    const groups = results.map((e) => e.group);
    // Never the same group in two separate runs.
    expect(groups.filter((g, i) => i === 0 || g !== groups[i - 1])).toEqual([...new Set(groups)]);
    expect(groups[0]).toBe('Projects');
    const notes = search(index, 'migrations');
    expect(notes[0]).toMatchObject({ group: 'Notes', label: 'Migrations' });
    expect(search(index, 'a', 3)).toHaveLength(3);
  });
});
