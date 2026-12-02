// Every illustration in @pongpakbn/illustrations, grouped by the package's own catalog (title and "use when"), so this
// page cannot drift from the package. Drawings use currentColor, so they follow the brand and mode in the toolbar.
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { illustrationCatalog, illustrationCategories, illustrations, type IllustrationName } from '@pongpakbn/illustrations';

const meta = {
  title: 'Foundations/Illustrations',
  parameters: { docs: { disable: true }, controls: { disable: true }, actions: { disable: true } },
  tags: ['!autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** Categories named after one product. They live in the shared package today, but are not shared drawings. */
const PRODUCT_CATEGORIES = new Set(['riphsa', 'vaultessed']);

const pascal = (name: string) => name.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());

function Tile({ name, title, use }: { name: IllustrationName; title: string; use: string }) {
  const Drawing = illustrations[name];
  return (
    <figure className="m-0 flex flex-col gap-stack-xs rounded-container-md border border-border-subtle bg-surface-card p-inset-sm">
      <div className="flex aspect-[4/3] items-center justify-center text-text-primary">
        <Drawing className="h-full w-full" />
      </div>
      <figcaption className="flex flex-col gap-stack-xs">
        <span className="text-label-md text-text-primary">{title}</span>
        <code className="font-mono text-caption text-text-secondary">{`<${pascal(name)}Illustration />`}</code>
        <span className="text-body-sm text-text-secondary">{use}</span>
      </figcaption>
    </figure>
  );
}

function Category({ id, title }: { id: string; title: string }) {
  const items = illustrationCatalog.filter((i) => i.category === id);
  if (!items.length) return null;
  return (
    <section aria-labelledby={`ill-${id}`} className="flex flex-col gap-stack-sm">
      <h3 id={`ill-${id}`} className="text-heading-sm text-text-primary">{title} <span className="text-text-secondary">({items.length})</span></h3>
      <div className="grid gap-inline-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((i) => <Tile key={i.name} name={i.name} title={i.title} use={i.use} />)}
      </div>
    </section>
  );
}

export const Gallery: Story = {
  render: () => {
    const shared = illustrationCategories.filter((c) => !PRODUCT_CATEGORIES.has(c.id));
    const product = illustrationCategories.filter((c) => PRODUCT_CATEGORIES.has(c.id));
    return (
      <div className="flex flex-col gap-stack-xl">
        <div className="flex max-w-prose flex-col gap-stack-xs">
          <h2 className="text-heading-lg text-text-primary">Illustrations</h2>
          <p className="text-body-md text-text-secondary">
            Hand-drawn line illustrations from <code>@pongpakbn/illustrations</code>. They use <code>currentColor</code>, so
            they follow the brand and light or dark mode. Use them in the <code>illustration</code> slot of EmptyState and
            ErrorState at page level; small states inside a card keep an icon. They are decorative: the heading beside
            them says what they show (pass <code>label</code> only when nothing else does).
          </p>
        </div>
        {shared.map((c) => <Category key={c.id} id={c.id} title={c.title} />)}
        {product.length > 0 && (
          <div className="flex flex-col gap-stack-lg border-t border-border-subtle pt-inset-lg">
            <div className="flex max-w-prose flex-col gap-stack-xs">
              <h2 className="text-heading-md text-text-primary">Product-specific</h2>
              <p className="text-body-md text-text-secondary">
                These were drawn for one product and are in the shared package only for now. Prefer a shared drawing
                above; do not use these in another product. Whether they move into their product or become shared
                drawings is an open decision.
              </p>
            </div>
            {product.map((c) => <Category key={c.id} id={c.id} title={c.title} />)}
          </div>
        )}
      </div>
    );
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('figure').length).toBe(illustrationCatalog.length);
  },
};
