import type { Meta, StoryObj } from '@storybook/react-vite';
import { Stack, Inline, Grid, Container } from './layout.js';
import { Card } from './card.js';
import { Badge } from './badge.js';
import { useProjects } from '../test/fixtures.js';
import { useT } from '../test/story-i18n.js';

const meta = {
  title: 'Components/Layout/Stack, Inline, Grid',
  component: Stack,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `Layout primitives: **Stack** (vertical), **Inline** (horizontal, wraps by default), **Grid** (1 column on phones, up to \`columns\` on wide screens) and **Container** (page width). Spacing is accepted only as a token name (\`xs\`–\`xl\`), never a number, so layouts cannot drift off the scale.

**Use** them for the space *between* things. Padding inside a surface belongs to the component (Card, SectionCard) or to an \`inset\` token utility.

**Accessibility:** no semantics of their own; pass \`as="ul"\` / \`as="section"\` when the group means something.

**Tokens:** \`space.stack.*\` and \`space.inline.*\`.

**Products may** choose the gap, alignment and element. **Products may not** add arbitrary gaps (\`gap-[13px]\`) next to them; lint reports it.

**References:** Every Layout's [Stack](https://every-layout.dev/layouts/stack/) and [Cluster](https://every-layout.dev/layouts/cluster/) ideas · Source: \`packages/ui/src/components/layout.tsx\``,
      },
    },
  },
} satisfies Meta<typeof Stack>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primitives: Story = {
  render: function Render() {
    const t = useT();
    const projects = useProjects().slice(0, 3);
    return (
      <Container>
        <Stack gap="lg">
          <Inline gap="sm" justify="between">
            <strong>{t('โปรเจกต์ล่าสุด', 'Recent projects')}</strong>
            <span className="text-text-secondary">{t('gap เป็น token เท่านั้น', 'Gaps are tokens only')}</span>
          </Inline>
          <Grid columns={3} gap="md">
            {projects.map((p) => (
              <Card key={p.id}>
                <Stack gap="xs">
                  <strong>{p.name}</strong>
                  <Inline gap="xs"><span className="text-text-secondary">{p.owner}</span><Badge tone={p.status}>{p.statusLabel}</Badge></Inline>
                </Stack>
              </Card>
            ))}
          </Grid>
        </Stack>
      </Container>
    );
  },
};
