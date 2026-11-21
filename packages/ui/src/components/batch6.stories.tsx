import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { EditIcon, HistoryIcon, TrashIcon } from '@pongpakbn/icons';
import { SectionCard, SectionCardLink } from './section-card.js';
import { ActionMenu } from './action-menu.js';
import { FileDropzone } from './file-dropzone.js';
import { SignedAmount } from './signed-amount.js';
import { UsageMeter } from './usage-meter.js';
import { Field } from './field.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Batch 6',
  parameters: { layout: 'padded' },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const SectionCardWithLink: Story = {
  render: function Render() {
    const t = useT();
    return (
      <div className="max-w-md">
        <SectionCard title={t('บิลที่ใกล้ถึงกำหนด', 'Upcoming bills')} description={t('ต้องจ่ายใน 14 วัน ฿6,500.00', '฿6,500.00 due in 14 days')} action={<SectionCardLink href="#bills" />}>
          <ul className="flex flex-col gap-stack-sm text-body-md">
            <li className="flex justify-between"><span>{t('ค่าเช่าหอพัก', 'Rent')}</span><SignedAmount amount={6500} sign="none" /></li>
            <li className="flex justify-between"><span>Netflix</span><SignedAmount amount={419} sign="none" /></li>
          </ul>
        </SectionCard>
      </div>
    );
  },
};

export const ActionMenuOnARow: Story = {
  render: function Render() {
    const t = useT();
    const [last, setLast] = useState('');
    return (
      <div className="flex max-w-md items-center justify-between gap-inline-md rounded-container-sm border border-border-subtle p-inset-sm">
        <span>Netflix · ฿419.00</span>
        <span className="text-caption text-text-secondary">{last}</span>
        <ActionMenu
          label={t('ตัวเลือกของบิล Netflix', 'Options for Netflix bill')}
          items={[
            { label: t('ประวัติการจ่าย', 'Payment history'), icon: <HistoryIcon />, onSelect: () => setLast('history') },
            { label: t('แก้ไข', 'Edit'), icon: <EditIcon />, onSelect: () => setLast('edit') },
            { label: t('ลบ', 'Delete'), icon: <TrashIcon />, destructive: true, onSelect: () => setLast('delete') },
          ]}
        />
      </div>
    );
  },
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button');
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(await within(document.body).findAllByRole('menuitem')).toHaveLength(3);
    // Close it again (as the Popover story does): an open modal menu hides the page from AT, which
    // the a11y pass after play would report. Focus returns to the trigger after the exit animation.
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const FileDropzoneStates: Story = {
  render: function Render() {
    const t = useT();
    const [file, setFile] = useState<File | null>(null);
    return (
      <div className="flex max-w-md flex-col gap-stack-lg">
        <Field label={t('ไฟล์ PDF จาก SCB EASY', 'PDF statement')}>
          <FileDropzone accept=".pdf,application/pdf" file={file} onFileChange={setFile} hint={t('PDF ไม่เกิน 20 MB', 'PDF up to 20 MB')} />
        </Field>
        <Field label={t('เลือกไฟล์แล้ว', 'With a file')}>
          <FileDropzone file={new File(['x'.repeat(860_000)], 'statement-2026-11.pdf')} onFileChange={() => {}} />
        </Field>
        <Field label={t('ปิดใช้งาน', 'Disabled')} disabled>
          <FileDropzone file={null} onFileChange={() => {}} />
        </Field>
      </div>
    );
  },
};

export const SignedAmounts: Story = {
  render: () => (
    <div className="flex flex-col gap-stack-sm text-body-lg">
      <SignedAmount amount={45000} sign="+" colored />
      <SignedAmount amount={120.5} sign="-" colored />
      <SignedAmount amount={-31.17} />
      <SignedAmount amount={1234.5} currency="USD" />
    </div>
  ),
};

export const UsageMeters: Story = {
  render: function Render() {
    const t = useT();
    return (
      <div className="flex max-w-sm flex-col gap-stack-lg">
        <UsageMeter label={t('บันเทิง', 'Entertainment')} value={419} max={1000} />
        <UsageMeter label={t('ที่อยู่อาศัย', 'Housing')} value={6500} max={7000} />
        <UsageMeter label={t('เดินทาง', 'Transport')} value={500} max={480} />
      </div>
    );
  },
};
