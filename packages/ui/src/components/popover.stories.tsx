import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { CopyIcon, ExternalLinkIcon } from '@pongpakbn/icons';
import { Button } from './button.js';
import { Field } from './field.js';
import { Input } from './input.js';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from './popover.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Overlays/Popover',
  component: PopoverContent,
  parameters: {
    docs: {
      description: {
        component: `A non-modal floating panel with interactive content (share, quick edit), anchored to a trigger.

**Use** it for a small task that belongs next to its trigger and does not block the page. For a list of actions use **DropdownMenu**; for a task that needs full attention use **Modal**; for a one-line hint use **Tooltip**.

**Accessibility:** the trigger exposes \`aria-expanded\` and \`aria-controls\`; Esc closes and returns focus; placement is collision-aware. Give the panel an \`aria-label\` when it has no heading. Portalled, so it takes the theme from \`<html data-brand data-theme>\`.

**Tokens:** \`color.surface.overlay\`, \`elevation.overlay\`, \`layer.popover\`.

**Products may** put forms and buttons inside. **Products may not** nest popovers or put the only copy of important information in one.

**References:** WAI-ARIA APG [Disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) · Built on [Radix Popover](https://www.radix-ui.com/primitives/docs/components/popover) · Contract: \`docs/architecture/05 §Popover\``,
      },
    },
  },
} satisfies Meta<typeof PopoverContent>;
export default meta;
type Story = StoryObj<typeof meta>;

function ShareDemo() {
  const t = useT();
  return (
    <div className="flex min-h-[16rem] items-start">
      <Popover>
        <PopoverTrigger asChild><Button variant="secondary" iconStart={<ExternalLinkIcon size="sm" />}>{t('แชร์', 'Share')}</Button></PopoverTrigger>
        <PopoverContent aria-label={t('แชร์โปรเจกต์', 'Share project')} align="start">
          <p className="text-label-md">{t('ลิงก์สำหรับผู้มีสิทธิ์', 'Link for people with access')}</p>
          <Field label={t('ลิงก์', 'Link')} labelHidden><Input readOnly defaultValue="https://atlas.example.com/p/42" /></Field>
          <div className="flex justify-end gap-inline-sm">
            <PopoverClose asChild><Button size="sm" variant="ghost">{t('ปิด', 'Close')}</Button></PopoverClose>
            <Button size="sm" iconStart={<CopyIcon size="sm" />}>{t('คัดลอก', 'Copy')}</Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export const Share: Story = {
  render: () => <ShareDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const trigger = canvas.getByRole('button', { name: t('แชร์', 'Share') });
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await within(document.body).findByRole('dialog', { name: t('แชร์โปรเจกต์', 'Share project') });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(trigger).toHaveFocus()); // after the exit animation
  },
};

