import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { Chart } from './chart.js';
import { Card } from './card.js';
import { useMonthlySignups, useWeeklyActivity } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Data display/Chart',
  component: Chart,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Bar and line charts with the design system's colours, a legend and a built-in **View as table** switch.

**Use** a chart when the shape of the data matters (trend, comparison). When people need exact values, lead with a table. At most 6 series: more is unreadable and exceeds the palette, so extras are dropped with a warning.

**Accessibility:** the same data is always available as a real \`<table>\` ("View as table"), the alternative for screen readers, low vision and anyone who needs exact numbers. A legend is always shown, so colour is never the only identifier. Give every chart a \`title\`.

**Tokens:** \`color.chart.categorical.1\`–\`6\`, \`color.chart.axis\`, \`color.chart.grid\`, \`color.chart.label\`. Brands recolour charts there.

**Products may** choose bar or line, series, labels and \`formatValue\`. **Products may not** pass their own colours or hide the legend.

**References:** Built on [Recharts](https://recharts.org/) · W3C [Complex images tutorial](https://www.w3.org/WAI/tutorials/images/complex/) (why the table alternative) · Contract: \`docs/architecture/05 §Chart\``,
      },
    },
  },
} satisfies Meta<typeof Chart>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Bar: Story = {
  args: { title: '', data: [], xKey: '', series: [] },
  render: function Render() {
    const t = useT();
    return (
      <Card className="max-w-content">
        <Chart
          type="bar"
          title={t('ผู้ใช้งานรายวัน', 'Daily active users')}
          description={t('เปรียบเทียบเว็บกับแอป', 'Web vs app')}
          xKey="d"
          xLabel={t('วัน', 'Day')}
          data={useWeeklyActivity()}
          series={[{ key: 'web', label: t('เว็บ', 'Web') }, { key: 'app', label: t('แอป', 'App') }]}
          formatValue={(n) => `${n}k`}
        />
      </Card>
    );
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', { name: /ดูเป็นตาราง|View as table/ }));
    await expect(c.getByRole('table')).toBeInTheDocument();
  },
};

export const Line: Story = {
  args: { title: '', data: [], xKey: '', series: [] },
  render: function Render() {
    const t = useT();
    return (
      <Card className="max-w-content">
        <Chart type="line" title={t('ผู้ใช้ใหม่ต่อเดือน', 'New users per month')} xKey="m" data={useMonthlySignups()} series={[{ key: 'web', label: t('เว็บ', 'Web') }, { key: 'app', label: t('แอป', 'App') }, { key: 'partner', label: t('พาร์ตเนอร์', 'Partner') }]} />
      </Card>
    );
  },
};
