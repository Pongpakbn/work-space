import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { SearchIcon } from '@pongpakbn/icons';
import { Badge, Button, Card, EmptyState, ErrorState, Field, Input, LoadingState, Skeleton } from '@pongpakbn/ui';
import { PatternPage, pick, useProjects, useT } from './_shared.js';

type ListState = 'loading' | 'empty' | 'no-results' | 'error' | 'content';

function ListSkeleton() {
  return (
    <ul className="flex list-none flex-col gap-stack-sm p-0" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <li key={i}>
          <Card padding="sm" className="flex-row items-center gap-inline-md">
            <div className="flex-1"><Skeleton textClass="text-label-lg" className="w-1/3" /><Skeleton textClass="text-caption" className="w-1/2" /></div>
            <Skeleton shape="rect" className="h-icon-lg w-control-lg rounded-pill" />
          </Card>
        </li>
      ))}
    </ul>
  );
}

function ProjectList({ state, onRetry, onClear, query, setQuery }: { state: ListState; onRetry?: () => void; onClear?: () => void; query: string; setQuery: (q: string) => void }) {
  const t = useT();
  const projects = useProjects();
  const shown = projects.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <PatternPage
      title={t('โปรเจกต์', 'Projects')}
      actions={state !== 'empty' ? <Button>{t('สร้างโปรเจกต์', 'New project')}</Button> : undefined}
    >
      {state !== 'empty' && (
        <Field label={t('ค้นหาโปรเจกต์', 'Search projects')} labelHidden>
          <Input type="search" placeholder={t('ค้นหาโปรเจกต์', 'Search projects')} prefix={<SearchIcon />} value={query} onChange={(e) => setQuery(e.target.value)} />
        </Field>
      )}

      {state === 'loading' && <LoadingState delayMs={0} label={t('กำลังโหลดโปรเจกต์…', 'Loading projects…')}><ListSkeleton /></LoadingState>}

      {state === 'empty' && (
        <Card variant="outlined">
          <EmptyState variant="first-use" title={t('ยังไม่มีโปรเจกต์', 'No projects yet')} description={t('สร้างโปรเจกต์แรกเพื่อเริ่มทำงานร่วมกับทีม', 'Create your first project to start working with your team.')} primaryAction={<Button>{t('สร้างโปรเจกต์', 'New project')}</Button>} />
        </Card>
      )}

      {state === 'error' && (
        <Card variant="outlined">
          <ErrorState kind="server" live onRetry={onRetry} errorId="ERR-LIST-503" />
        </Card>
      )}

      {(state === 'content' || state === 'no-results') && (
        <>
          {(() => {
            const count = state === 'no-results' ? 0 : shown.length;
            return (
              <p role="status" className="text-caption text-text-secondary">
                {t(`${count} รายการ`, `${count} ${count === 1 ? 'project' : 'projects'}`)}
              </p>
            );
          })()}
          {state === 'no-results' || shown.length === 0 ? (
            <Card variant="outlined">
              <EmptyState variant="no-results" size="sm" title={t('ไม่พบผลลัพธ์', 'No results')} description={t('ลองเปลี่ยนคำค้นหา', 'Try a different search.')} primaryAction={<Button variant="secondary" onClick={onClear}>{t('ล้างการค้นหา', 'Clear search')}</Button>} />
            </Card>
          ) : (
            <ul className="flex list-none flex-col gap-stack-sm p-0">
              {shown.map((p) => (
                <li key={p.id}>
                  <Card padding="sm" className="flex-row items-center justify-between gap-inline-md">
                    <div className="flex min-w-0 flex-col">
                      <span className="text-label-lg text-text-primary">{p.name}</span>
                      <span className="text-caption text-text-secondary">{p.owner} · {p.updated}</span>
                    </div>
                    <Badge tone={p.status}>{p.statusLabel}</Badge>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PatternPage>
  );
}

function Static({ state }: { state: ListState }) {
  const [query, setQuery] = useState(state === 'no-results' ? 'zzz' : '');
  const effectiveState: ListState = state === 'no-results' ? 'content' : state;
  return <ProjectList state={effectiveState} query={query} setQuery={setQuery} onClear={() => setQuery('')} onRetry={() => {}} />;
}

/** Simulated fetch: loading → error → (retry) loading → content. */
function Live() {
  const [state, setState] = useState<ListState>('loading');
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState('');
  useEffect(() => {
    const id = setTimeout(() => setState(attempt === 0 ? 'error' : 'content'), 700);
    return () => clearTimeout(id);
  }, [attempt]);
  return (
    <ProjectList
      state={state}
      query={query}
      setQuery={setQuery}
      onClear={() => setQuery('')}
      onRetry={() => { setState('loading'); setAttempt((n) => n + 1); }}
    />
  );
}

const meta = {
  title: 'Patterns/List page states',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** any page that loads a collection (projects, orders, members). Every list has these five states, and products must handle **all** of them:

| State | Show | Why |
|---|---|---|
| **Loading** | \`LoadingState\` wrapping a **Skeleton shaped like the real rows** | No layout jump. One polite announcement. |
| **Empty (first use)** | \`EmptyState variant="first-use"\` with the create action. Hide search. | Explains the blank page and points to the next step. |
| **No results** | \`EmptyState variant="no-results"\` with **Clear search**. Keep the search box and focus. | Users know it was their filter, not missing data. |
| **Error** | \`ErrorState live\` with **Try again** and an error code | Recovery without reloading. Support gets a reference. |
| **Content** | Result count (\`role="status"\`), then the list (\`<ul>\`) | The count is announced when the search changes. |

**Order of checks:** loading → error → empty → no results → content. Never show "empty" while loading, or while a request has failed.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Loading: StoryObj = { render: () => <Static state="loading" /> };
export const Empty: StoryObj = { render: () => <Static state="empty" /> };
export const NoResults: StoryObj = { name: 'No results', render: () => <Static state="no-results" /> };
export const Error: StoryObj = { render: () => <Static state="error" /> };
export const Content: StoryObj = { render: () => <Static state="content" /> };

export const LiveFlow: StoryObj = {
  name: 'Live: loading → error → retry → content',
  // Animated timer flow (700ms): static Loading/Error/Content/NoResults stories hold the visual baselines.
  tags: ['no-visual'],
  render: () => <Live />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByText(t('กำลังโหลดโปรเจกต์…', 'Loading projects…'))).toBeInTheDocument();
    const retry = await canvas.findByRole('button', { name: t('ลองอีกครั้ง', 'Try again') }, { timeout: 3000 });
    await expect(canvas.getByRole('alert')).toBeInTheDocument();
    await userEvent.click(retry);
    await expect(await canvas.findByText('Atlas', {}, { timeout: 3000 })).toBeInTheDocument();
    // Search narrows the list; a miss shows "no results" with a way back.
    await userEvent.type(canvas.getByRole('searchbox'), 'zzz');
    await userEvent.click(await canvas.findByRole('button', { name: t('ล้างการค้นหา', 'Clear search') }));
    await waitFor(() => expect(canvas.getByText('Atlas')).toBeInTheDocument());
  },
};
