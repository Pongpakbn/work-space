import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn } from 'storybook/test';
import { ErrorState, type ErrorKind } from './error-state.js';
import { pick } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Feedback/ErrorState',
  component: ErrorState,
  parameters: {
    docs: {
      description: {
        component: `A region or page that failed, with a way to recover. Kinds \`generic\`, \`offline\`, \`not-found\`, \`forbidden\` and \`server\` each come with localised default copy; a retry button and a selectable error code for support.

**Use** it where the content would have been. For a failed action (save, delete) use a Toast; for a problem with a field use the Field's error.

**Accessibility:** \`live\` makes an error injected into the page \`role="alert"\`; \`autoFocus\` moves focus to the heading on page-level errors. Never show stack traces or blame the user.

**Tokens:** \`feedback.danger.*\` (icon), \`text.*\`.

**Products may** override the title and description, add a secondary action and an error id. **Products may not** show raw error messages from the server.

**References:** WAI-ARIA APG [Alert pattern](https://www.w3.org/WAI/ARIA/apg/patterns/alert/) · NN/g [Error message guidelines](https://www.nngroup.com/articles/error-message-guidelines/) · Contract: \`docs/architecture/05 §ErrorState\``,
      },
    },
  },
} satisfies Meta<typeof ErrorState>;
export default meta;

export const Retry: StoryObj<{ kind: ErrorKind; onRetry: () => void }> = {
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

export const Kinds: StoryObj = {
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
