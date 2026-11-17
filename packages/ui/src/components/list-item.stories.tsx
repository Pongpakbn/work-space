import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { BellIcon, GlobeIcon, LockIcon, LogOutIcon, MailIcon, UserIcon } from '@pongpakbn/icons';
import { Card } from './card.js';
import { List, ListItem } from './list.js';
import { Switch } from './switch.js';
import { pick, useT } from '../test/story-i18n.js';

function SettingsDemo() {
  const t = useT();
  return (
    <Card padding="none" className="max-w-prose overflow-hidden">
      <List>
        <ListItem leading={<UserIcon />} title={t('บัญชี', 'Account')} description={t('ชื่อ อีเมล รูปโปรไฟล์', 'Name, email, photo')} href="#account" />
        <ListItem leading={<LockIcon />} title={t('ความปลอดภัย', 'Security')} meta={t('เปิดใช้ 2FA', '2FA on')} href="#security" />
        <ListItem leading={<GlobeIcon />} title={t('ภาษา', 'Language')} meta="ไทย" href="#language" />
        <ListItem leading={<BellIcon />} title={t('การแจ้งเตือน', 'Notifications')} trailing={<Switch label={t('การแจ้งเตือน', 'Notifications')} defaultChecked className="[&_label]:sr-only" />} />
        <ListItem leading={<MailIcon />} title={t('อีเมลสรุปรายสัปดาห์', 'Weekly email digest')} trailing={<Switch label={t('อีเมลสรุปรายสัปดาห์', 'Weekly email digest')} className="[&_label]:sr-only" />} />
        <ListItem leading={<LogOutIcon />} title={t('ออกจากระบบ', 'Sign out')} onClick={() => {}} />
      </List>
    </Card>
  );
}

const meta = {
  title: 'Components/Data display/ListItem',
  component: ListItem,
  args: { title: 'บัญชี', description: 'ชื่อ อีเมล รูปโปรไฟล์', meta: '', href: '#account', current: false, disabled: false },
  argTypes: { leading: { control: false }, trailing: { control: false }, linkAs: { control: false } },
  render: (args) => <Card padding="none" className="max-w-prose overflow-hidden"><List><ListItem {...args} meta={args.meta || undefined} leading={<UserIcon />} /></List></Card>,
  parameters: {
    docs: {
      description: {
        component: `Rows for settings pages, menus and mobile lists, inside \`<List>\` (\`role="list"\`, dividers by default).

**One interactive element per row:** the whole row is a **link** (\`href\`, chevron by default) or a **button** (\`onClick\`), **or** a **trailing control** (Switch, IconButton) is the interactive part. Never a clickable row with buttons inside it. \`current\` marks the current page (\`aria-current="page"\`) in navigation lists. Rows are ≥44px tall on touch.

Pass \`linkAs={Link}\` (next/link) for client-side navigation.`,
      },
    },
  },
} satisfies Meta<typeof ListItem>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const SettingsList: Story = {
  render: () => <SettingsDemo />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('link', { name: new RegExp(t('บัญชี', 'Account')) })).toBeInTheDocument();
    await expect(canvas.getByRole('switch', { name: t('การแจ้งเตือน', 'Notifications') })).toHaveAttribute('aria-checked', 'true');
    await expect(canvas.getByRole('button', { name: t('ออกจากระบบ', 'Sign out') })).toBeInTheDocument();
  },
};
