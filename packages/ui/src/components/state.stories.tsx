import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';
import { EmptyState, type EmptyStateProps } from './empty-state.js';
import { LoadingState } from './loading-state.js';
import { ErrorState, type ErrorKind } from './error-state.js';
import { Skeleton } from './skeleton.js';
import { Button } from './button.js';
import { pick, useT } from '../test/story-i18n.js';

// One file, three components: they share a layout and are usually chosen together
// (loading → empty | content | error).

const meta = {
  title: 'Components/Feedback/States',
  component: EmptyState,
  args: { title: '' },
  parameters: {
    docs: {
      description: {
        component: `Three related components for the moments a screen has no normal content. Pick one by state: **loading → empty | content | error**.

**EmptyState** says why there's nothing and what to do next. Variants: \`first-use\`, \`no-results\` (keep focus on the filter and announce the count), \`cleared\`. It's server-safe. Never show it while loading.

**LoadingState** shows nothing for fast loads (\`delayMs\` 300). It then announces once via \`role="status"\` and switches to "still loading" after 10s. Pass a Skeleton as children to show a layout instead of a spinner. The label stays for screen readers.

**ErrorState** shows a failure with recovery. Kinds: \`generic\`, \`offline\`, \`not-found\`, \`forbidden\`, \`server\`, each with localized default copy. It has a retry button and a selectable error code. \`live\` makes injected errors \`role="alert"\`, and \`autoFocus\` moves focus to the heading on page-level errors. Never show stack traces or blame the user.`,
      },
    },
  },
} satisfies Meta<typeof EmptyState>;
export default meta;

function EmptyDemo({ variant }: Pick<EmptyStateProps, 'variant'>) {
  const t = useT();
  const copy = {
    'first-use': [t('ยังไม่มีโปรเจกต์', 'No projects yet'), t('สร้างโปรเจกต์แรกเพื่อเริ่มทำงานร่วมกับทีม', 'Create your first project to start working with your team.'), t('สร้างโปรเจกต์', 'Create project')],
    'no-results': [t('ไม่พบผลลัพธ์', 'No results'), t('ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง', 'Try a different search or clear the filters.'), t('ล้างตัวกรอง', 'Clear filters')],
    cleared: [t('จัดการครบแล้ว', 'All caught up'), t('ไม่มีงานค้างในตอนนี้', 'Nothing left to do right now.'), ''],
  }[variant ?? 'first-use'];
  return <EmptyState variant={variant} title={copy[0]} description={copy[1]} primaryAction={copy[2] ? <Button variant={variant === 'no-results' ? 'secondary' : 'primary'}>{copy[2]}</Button> : undefined} />;
}

export const Empty: StoryObj<{ variant: EmptyStateProps['variant'] }> = {
  args: { variant: 'first-use' },
  argTypes: { variant: { control: 'inline-radio', options: ['first-use', 'no-results', 'cleared'] } },
  render: (args) => <EmptyDemo variant={args.variant} />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('heading', { name: t('ยังไม่มีโปรเจกต์', 'No projects yet') })).toBeInTheDocument();
  },
};

export const Loading: StoryObj = {
  render: () => <LoadingState />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    const status = canvas.getByRole('status');
    await expect(await within(status).findByText(t('กำลังโหลด…', 'Loading…'))).toBeInTheDocument();
  },
};

export const LoadingWithSkeleton: StoryObj = {
  render: () => (
    <LoadingState delayMs={0}>
      <div className="flex max-w-prose flex-col gap-stack-sm"><Skeleton textClass="text-heading-md" className="w-1/2" /><Skeleton lines={3} /></div>
    </LoadingState>
  ),
};

export const StillLoading: StoryObj = {
  name: 'Loading (still loading after a while)',
  render: () => <LoadingState delayMs={0} stillLoadingMs={1200} />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    await expect(await canvas.findByText(t('ยังโหลดอยู่ อาจใช้เวลาสักครู่…', 'Still loading. This may take a moment…'), {}, { timeout: 3000 })).toBeInTheDocument();
  },
};

export const Error: StoryObj<{ kind: ErrorKind; onRetry: () => void }> = {
  args: { kind: 'generic', onRetry: fn() },
  argTypes: { kind: { control: 'select', options: ['generic', 'offline', 'not-found', 'forbidden', 'server'] } },
  render: (args) => <ErrorState kind={args.kind} onRetry={args.onRetry} errorId="ERR-7F3A-0915" />,
  play: async ({ canvas, args, userEvent, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('heading', { name: t('เกิดข้อผิดพลาด', 'Something went wrong') })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', { name: t('ลองอีกครั้ง', 'Try again') }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

export const ErrorKinds: StoryObj = {
  render: () => (
    <div className="grid gap-stack-md md:grid-cols-2">
      {(['offline', 'not-found', 'forbidden', 'server'] as const).map((kind) => (
        <div key={kind} className="rounded-container-md border border-border-subtle bg-surface-card">
          <ErrorState kind={kind} size="sm" headingLevel={3} onRetry={kind === 'offline' || kind === 'server' ? () => {} : undefined} />
        </div>
      ))}
    </div>
  ),
};
