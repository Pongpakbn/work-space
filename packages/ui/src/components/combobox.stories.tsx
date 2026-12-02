import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Combobox } from './combobox.js';
import { Stack } from './layout.js';
import { useCities } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Forms/Combobox',
  component: Combobox,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `A searchable dropdown for long lists, single or multiple selection. Static options are filtered here; pass \`onSearch\` to load options from a server (filtering is then yours).

**Use** it instead of Select when the list is long enough that people would rather type (about 10+ options). For a handful of options use Select or RadioGroup.

**Accessibility:** ARIA 1.2 editable combobox with list autocomplete. The input keeps DOM focus and options are reached with \`aria-activedescendant\`. Matching is NFC-normalised and case-folded, and Enter is ignored during an IME composition, so confirming a Thai candidate never selects an option by accident.

**Tokens:** \`color.control.*\` (field), \`color.surface.overlay\` and \`elevation.overlay\` (list), \`color.interactive.hover/selected\` (options), \`layer.dropdown\`.

**Products may** pass options, descriptions and disabled options, and search on the server. **Products may not** replace the list rendering or put interactive content inside options.

**References:** WAI-ARIA APG [Combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) · Built on [Radix Popover](https://www.radix-ui.com/primitives/docs/components/popover) · Contract: \`docs/architecture/05 §Combobox\``,
      },
    },
  },
} satisfies Meta<typeof Combobox>;
export default meta;
type Story = StoryObj<typeof meta>;

function ComboboxDemo() {
  const t = useT();
  const cities = useCities();
  const [many, setMany] = useState<string[]>(['bkk']);
  return (
    <Stack gap="md" className="max-w-prose">
      <Combobox aria-label={t('จังหวัด', 'Province')} options={cities} />
      <Combobox multiple aria-label={t('หลายจังหวัด', 'Provinces')} options={cities} value={many} onValueChange={setMany} />
    </Stack>
  );
}
export const SingleAndMultiple: Story = {
  args: { options: [] },
  render: () => <ComboboxDemo />,
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getAllByRole('combobox')[0]!;
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
  },
};
