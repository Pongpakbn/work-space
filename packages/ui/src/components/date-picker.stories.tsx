import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { DatePicker, DateRangePicker, type DateRange } from './date-picker.js';
import { Field } from './field.js';
import { Stack } from './layout.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Forms/DatePicker',
  component: DatePicker,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `**DatePicker** (one date) and **DateRangePicker** (start and end): a typed date field with a calendar popover. **Calendar** is the grid on its own. Values are ISO strings (\`"2026-11-16"\`), never \`Date\` objects, so time zones cannot shift the day.

**Use** it for dates people may type or pick. Typing \`dd/mm/yyyy\` is often faster than the calendar, so the field always accepts both.

**Accessibility:** the calendar is a dialog with a grid; arrows move by day, PageUp/PageDown by month, Home/End to the week's ends, Enter selects, Esc closes and returns focus. Invalid text gets an error message instead of being silently dropped.

**Locale:** Thai shows Buddhist-era years (พ.ศ.) and starts the week on Sunday; English shows CE and starts on Monday. A typed 4-digit year of 2400 or more is read as พ.ศ. in either language; two-digit years are rejected as ambiguous.

**Tokens:** \`color.control.*\` (field), \`color.surface.overlay\` and \`elevation.overlay\` (calendar), \`color.action.primary.*\` (selected day).

**Products may** set \`min\`/\`max\` and use it inside a Field. **Products may not** store the displayed text; store the ISO value.

**References:** WAI-ARIA APG [Date picker dialog example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/) · Contract: \`docs/architecture/05 §DatePicker\` · Thai calendar rules: \`docs/architecture/07-localization.md\``,
      },
    },
  },
} satisfies Meta<typeof DatePicker>;
export default meta;
type Story = StoryObj<typeof meta>;

function DateDemo() {
  const t = useT();
  const [d, setD] = useState<string | null>('2026-11-16');
  const [r, setR] = useState<DateRange>({ start: null, end: null });
  return (
    <Stack gap="lg" className="max-w-prose">
      <Field label={t('วันเริ่มโปรเจกต์', 'Project start date')} id="story-date">
        <DatePicker id="story-date" value={d} onValueChange={setD} />
      </Field>
      <code className="text-caption text-text-secondary">value = {String(d)}</code>
      <DateRangePicker value={r} onValueChange={setR} />
      <code className="text-caption text-text-secondary">{JSON.stringify(r)}</code>
    </Stack>
  );
}
export const SingleAndRange: Story = {
  render: () => <DateDemo />,
  play: async ({ canvasElement }) => {
    await expect((canvasElement.querySelector('#story-date') as HTMLInputElement).value).toMatch(/^16\/11\/(2569|2026)$/);
  },
};
