import type { Meta, StoryObj } from '@storybook/react-vite';
import { SectionCard, SectionCardLink } from './section-card.js';
import { useTasks } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Layout/SectionCard',
  component: SectionCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `A titled region of a dashboard or overview page: title and optional description on the start side, one action on the end side (usually **SectionCardLink**, "View all"), then the content. One shape, so the action never moves between cards.

**Use** it to group a summary that links to a fuller page. For a plain surface without a header use **Card**.

**Accessibility:** renders \`<section aria-labelledby>\`, so each card is a named region screen-reader users can jump between. Pick \`titleAs\` to keep the page's heading order.

**Tokens:** \`card.*\` (surface, radius, padding), \`text.*\`.

**Products may** put any content inside and choose the heading level. **Products may not** put more than one action in the header; extra actions go in the content or an ActionMenu.

**References:** WAI [Page regions tutorial](https://www.w3.org/WAI/tutorials/page-structure/regions/) · Contract: \`docs/architecture/05 §SectionCard\``,
      },
    },
  },
} satisfies Meta<typeof SectionCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const WithViewAll: Story = {
  args: { title: '' },
  render: function Render() {
    const t = useT();
    const tasks = useTasks();
    return (
      <div className="max-w-md">
        <SectionCard title={t('งานที่ใกล้ครบกำหนด', 'Tasks due soon')} description={t(`${tasks.length} งานภายในสัปดาห์นี้`, `${tasks.length} tasks this week`)} action={<SectionCardLink href="#tasks" />}>
          <ul className="flex flex-col gap-stack-sm text-body-md">
            {tasks.map((task) => (
              <li key={task.id} className="flex justify-between gap-inline-md">
                <span>{task.title}<span className="block text-caption text-text-secondary">{task.project}</span></span>
                <span className="shrink-0 text-text-secondary">{task.due}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      </div>
    );
  },
};
