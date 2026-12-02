import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { BellIcon, LockIcon, MailIcon, MoonIcon, UserIcon } from '@pongpakbn/icons';
import { Card, List, ListItem, Switch } from '@pongpakbn/ui';
import { PatternPage, pick, useT } from './_shared.js';

function SettingsPage() {
  const t = useT();
  const [prefs, setPrefs] = useState({ push: true, email: false, dark: false });
  const toggle = (k: keyof typeof prefs) => (v: boolean) => setPrefs((p) => ({ ...p, [k]: v }));
  const hidden = (text: string) => <span className="sr-only">{text}</span>;

  return (
    <PatternPage title={t('ตั้งค่า', 'Settings')}>
      <section aria-labelledby="s-account" className="flex flex-col gap-stack-sm">
        <h3 id="s-account" className="text-label-lg text-text-secondary">{t('บัญชี', 'Account')}</h3>
        <Card className="p-0">
          <List aria-labelledby="s-account">
            <ListItem leading={<UserIcon />} title={t('โปรไฟล์', 'Profile')} description={t('ชื่อและรูปภาพ', 'Name and photo')} href="#profile" />
            <ListItem leading={<LockIcon />} title={t('ความปลอดภัย', 'Security')} meta={t('เปิดใช้ 2FA', '2FA on')} href="#security" />
          </List>
        </Card>
      </section>

      <section aria-labelledby="s-notify" className="flex flex-col gap-stack-sm">
        <h3 id="s-notify" className="text-label-lg text-text-secondary">{t('การแจ้งเตือน', 'Notifications')}</h3>
        <Card className="p-0">
          {/* Rows with a trailing Switch: the Switch is the only interactive element in the row. */}
          <List aria-labelledby="s-notify">
            <ListItem leading={<BellIcon />} title={t('แจ้งเตือนแบบพุช', 'Push notifications')} trailing={<Switch label={hidden(t('แจ้งเตือนแบบพุช', 'Push notifications'))} checked={prefs.push} onCheckedChange={toggle('push')} />} />
            <ListItem leading={<MailIcon />} title={t('สรุปทางอีเมล', 'Email digest')} description={t('ทุกเช้าวันจันทร์', 'Every Monday morning')} trailing={<Switch label={hidden(t('สรุปทางอีเมล', 'Email digest'))} checked={prefs.email} onCheckedChange={toggle('email')} />} />
          </List>
        </Card>
      </section>

      <section aria-labelledby="s-look" className="flex flex-col gap-stack-sm">
        <h3 id="s-look" className="text-label-lg text-text-secondary">{t('การแสดงผล', 'Appearance')}</h3>
        <Card className="p-0">
          <List aria-labelledby="s-look">
            <ListItem leading={<MoonIcon />} title={t('โหมดมืด', 'Dark mode')} trailing={<Switch label={hidden(t('โหมดมืด', 'Dark mode'))} checked={prefs.dark} onCheckedChange={toggle('dark')} />} />
          </List>
        </Card>
      </section>
    </PatternPage>
  );
}

const meta = {
  title: 'Patterns/Settings list',
  parameters: {
    // Patterns are whole flows with their own data: no controls, so the panel opens on Accessibility.
    controls: { disable: true },
    actions: { disable: true },
    layout: 'fullscreen',
    docs: {
      description: {
        component: `**Use for** settings and preference screens, especially on mobile.

Group related rows under a heading, each group in a \`Card\` with a \`List\`. A row is either **navigation** (\`href\`, chevron, whole row is the link) or **a toggle** (\`trailing\` Switch). Never both in one row: one focusable thing per row. The Switch's label is visually hidden because the row title is already visible; it is still the accessible name.

Settings that apply immediately need no Save button. Say so with the toggle's state, not with a toast.`,
      },
    },
  },
} satisfies Meta;
export default meta;

export const Settings: StoryObj = {
  render: () => <SettingsPage />,
  play: async ({ canvas, userEvent, globals }) => {
    const t = pick(globals);
    const sw = canvas.getByRole('switch', { name: t('สรุปทางอีเมล', 'Email digest') });
    await expect(sw).not.toBeChecked();
    await userEvent.click(sw);
    await expect(sw).toBeChecked();
    await expect(canvas.getByRole('link', { name: new RegExp(t('โปรไฟล์', 'Profile')) })).toBeInTheDocument();
  },
};
