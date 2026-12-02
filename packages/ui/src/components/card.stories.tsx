import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './button.js';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, type CardProps } from './card.js';
import { useT } from '../test/story-i18n.js';

function CardDemo(props: CardProps & { label?: string }) {
  const t = useT();
  return (
    <Card {...props} className="max-w-[24rem]">
      <CardHeader>
        <CardTitle>{t('งานที่เสร็จเดือนนี้', 'Tasks completed this month')}</CardTitle>
        <CardDescription>{props.label ?? t('รวมทุกโปรเจกต์ที่ใช้งาน', 'Across all active projects')}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-heading-xl tabular-nums">128</p>
        <p className="text-caption text-text-secondary">{t('อัปเดตล่าสุด 14 พ.ย. 2569', 'Last updated 14 Nov 2026')}</p>
      </CardContent>
      <CardFooter>
        <Button variant="ghost" size="sm">{t('ดูทั้งหมด', 'View all')}</Button>
      </CardFooter>
    </Card>
  );
}

const meta = {
  title: 'Components/Layout/Card',
  component: Card,
  args: { variant: 'elevated', padding: 'md' },
  argTypes: {
    variant: { control: 'inline-radio', options: ['elevated', 'outlined', 'filled'] },
    padding: { control: 'inline-radio', options: ['none', 'sm', 'md', 'lg'] },
  },
  render: (args) => <CardDemo {...args} />,
  parameters: {
    docs: {
      description: {
        component: `A container grouping related content on a surface. Parts: \`CardHeader\`, \`CardTitle\` (heading level via \`as\`), \`CardDescription\`, \`CardContent\`, \`CardFooter\`.

**Use** it for a self-contained group of content. A titled dashboard region with a "View all" action is a **SectionCard**. Server-component safe: no hooks, no client directive.

**Accessibility:** no role of its own; give the title a heading level (\`as\`) that fits the page outline.

**Tokens:** \`color.surface.card\`, \`color.border.subtle\`, \`elevation.raised\`, \`radius.container.md\` (crisper in Brand A, rounder in Brand B).

**Products may** wrap Card in domain cards (e.g. \`ProjectCard\`) and pick the variant and padding. **Products may not** change its radius, shadow or background.

**References:** Contract: \`docs/architecture/05 §Card\``,
      },
    },
  },
} satisfies Meta<typeof Card>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Variants: Story = {
  render: () => (
    <div className="grid gap-stack-md md:grid-cols-3">
      {(['elevated', 'outlined', 'filled'] as const).map((variant) => <CardDemo key={variant} variant={variant} label={`variant="${variant}"`} />)}
    </div>
  ),
};
