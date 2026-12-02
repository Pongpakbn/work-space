import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';
import { IconButton } from './icon-button.js';
import { HeartIcon, MoreHorizontalIcon as MoreIcon, PlusIcon, TrashIcon } from '@pongpakbn/icons';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Actions/IconButton',
  component: IconButton,
  args: { label: 'ตัวเลือกเพิ่มเติม', icon: <MoreIcon />, variant: 'ghost', size: 'md', tooltip: true },
  argTypes: {
    icon: { control: false },
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    pressed: { control: 'boolean' },
  },
  parameters: {
    docs: {
      description: {
        component: `A compact action shown as an icon only (close, more, favourite).

**Use** it where space is tight and the icon is well known. When the icon is not obvious, use a **Button** with text.

**Accessibility:** \`label\` is required (TypeScript enforces it): it is the accessible name and the tooltip text. Toggle buttons use \`pressed\` (\`aria-pressed\`), and the label must not change when toggled. On coarse pointers the hit area grows to 44px even when the visual button is 32px.

**Tokens:** the same \`button.*\` tokens as Button; icon size from \`size.icon.*\`.

**Products may** choose the variant, size and icon from \`@pongpakbn/icons\`. **Products may not** use emoji or images as the icon.

**References:** WAI-ARIA APG [Button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) · Contract: \`docs/architecture/05 §IconButton\``,
      },
    },
  },
} satisfies Meta<typeof IconButton>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

function SetDemo() {
  const t = useT();
  return (
    <div className="flex items-center gap-inline-sm">
      <IconButton label={t('เพิ่มรายการ', 'Add item')} icon={<PlusIcon />} variant="primary" />
      <IconButton label={t('ตัวเลือกเพิ่มเติม', 'More options')} icon={<MoreIcon />} />
      <IconButton label={t('รายการโปรด', 'Favorite')} icon={<HeartIcon />} variant="secondary" pressed />
      <IconButton label={t('ลบ', 'Delete')} icon={<TrashIcon />} variant="danger" size="sm" />
    </div>
  );
}

export const Variants: Story = {
  render: () => <SetDemo />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('button', { name: t('รายการโปรด', 'Favorite') })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: t('เพิ่มรายการ', 'Add item') })).toHaveFocus();
    await expect(await within(document.body).findByRole('tooltip')).toHaveTextContent(t('เพิ่มรายการ', 'Add item'));
  },
};
