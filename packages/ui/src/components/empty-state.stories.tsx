import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { EmptyState, type EmptyStateProps } from './empty-state.js';
import { Button } from './button.js';
import { pick, useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Feedback/EmptyState',
  component: EmptyState,
  args: { title: '' },
  parameters: {
    docs: {
      description: {
        component: `Says why there is nothing to show and what to do next. One of the states a screen moves through: **loading → empty | content | error** (see the **List page states** pattern).

**Use** \`first-use\` when nothing has been created yet (offer the create action), \`no-results\` when a search or filter matched nothing (offer to clear it, keep focus on the filter and announce the count), \`cleared\` when everything is done. Never show it while loading; use LoadingState or Skeleton.

**Accessibility:** a real heading (\`headingLevel\`) and plain text; the icon or illustration is decorative. Server-component safe.

**Tokens:** \`text.*\`, \`background.subtle\` (icon tile), illustrations from \`@pongpakbn/illustrations\`.

**Products may** write the title, description and actions, and add an illustration at page level. **Products may not** leave the description out when the next step is not obvious.

**References:** NN/g [Empty state guidelines](https://www.nngroup.com/articles/empty-state-interface-design/) · Contract: \`docs/architecture/05 §EmptyState\``,
      },
    },
  },
} satisfies Meta<typeof EmptyState>;
export default meta;

function EmptyDemo({ variant }: Pick<EmptyStateProps, 'variant'>) {
  const t = useT();
  const copy = {
    'first-use': [t('ยังไม่มีโปรเจกต์', 'No projects yet'), t('สร้างโปรเจกต์แรกเพื่อเริ่มทำงานร่วมกับทีม', 'Create your first project to start working with your team.'), t('สร้างโปรเจกต์', 'Create project')],
    'no-results': [t('ไม่พบผลลัพธ์', 'No results'), t('ลองเปลี่ยนคำค้นหาหรือล้างตัวกรอง', 'Try a different search or clear the filters.'), t('ล้างตัวกรอง', 'Clear filters')],
    cleared: [t('จัดการครบแล้ว', 'All caught up'), t('ไม่มีงานค้างในตอนนี้', 'Nothing left to do right now.'), ''],
  }[variant ?? 'first-use'];
  return <EmptyState variant={variant} title={copy[0]} description={copy[1]} primaryAction={copy[2] ? <Button variant={variant === 'no-results' ? 'secondary' : 'primary'}>{copy[2]}</Button> : undefined} />;
}

export const Variants: StoryObj<{ variant: EmptyStateProps['variant'] }> = {
  args: { variant: 'first-use' },
  argTypes: { variant: { control: 'inline-radio', options: ['first-use', 'no-results', 'cleared'] } },
  render: (args) => <EmptyDemo variant={args.variant} />,
  play: async ({ canvas, globals }) => {
    const t = pick(globals);
    await expect(canvas.getByRole('heading', { name: t('ยังไม่มีโปรเจกต์', 'No projects yet') })).toBeInTheDocument();
  },
};

