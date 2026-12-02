import type { Meta, StoryObj } from '@storybook/react-vite';
import { Kbd } from './kbd.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Data display/Kbd',
  component: Kbd,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `A keyboard key or shortcut hint ("/", "Ctrl", "K"). Presentational: it names a key, it is not a control.

**Use** it beside the action it triggers ("Search /"), or in a menu item's shortcut. Never as the only way to find that action.

**Accessibility:** a native \`<kbd>\` element. Write the key name a screen reader can say ("Ctrl", not "^"). Text stays at the caption size (12px): smaller keycaps are hard to read, especially next to Thai.

**Tokens:** \`background.subtle\`, \`border.default\`, \`text.secondary\`, \`typography.caption\`.

**Products may** combine keys ("Ctrl" + "K"). **Products may not** make a Kbd clickable.

**References:** MDN [\`<kbd>\`](https://developer.mozilla.org/docs/Web/HTML/Element/kbd) · Source: \`packages/ui/src/components/kbd.tsx\``,
      },
    },
  },
} satisfies Meta<typeof Kbd>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Shortcuts: Story = {
  render: function Render() {
    const t = useT();
    return (
      <ul className="flex flex-col gap-stack-sm text-body-md">
        <li className="flex items-center gap-inline-sm">{t('ค้นหา', 'Search')} <Kbd>/</Kbd></li>
        <li className="flex items-center gap-inline-sm">{t('เปิดตัวค้นหาคำสั่ง', 'Open the command palette')} <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd></li>
        <li className="flex items-center gap-inline-sm">{t('ปิดหน้าต่าง', 'Close the dialog')} <Kbd>Esc</Kbd></li>
      </ul>
    );
  },
};
