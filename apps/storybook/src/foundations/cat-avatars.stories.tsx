import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';
import { CatAvatar, catAvatars, catAvatarIds, catAvatarSizes, catAvatarBackgrounds } from '@pongpakbn/cat-avatars';

const meta = {
  title: 'Components/Data display/CatAvatar',
  component: CatAvatar,
  args: { cat: 'ginger', size: 'xl', background: 'cream', alt: 'User profile' },
  argTypes: {
    cat: { control: 'select', options: catAvatarIds },
    size: { control: 'select', options: Object.keys(catAvatarSizes) },
    background: { control: 'select', options: Object.keys(catAvatarBackgrounds) },
    alt: { control: 'text' },
  },
  parameters: { docs: { description: { component: 'Eight original cat profiles. Use alt to identify the user when there is no adjacent name; leave alt empty beside an existing name. Copy packaged assets to public/cat-avatars before building a consuming app. Color artwork stays unchanged across themes.' } } },
} satisfies Meta<typeof CatAvatar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const AllCats: Story = {
  render: (_, { globals }) => <div className="grid grid-cols-2 gap-stack-md sm:grid-cols-4">
    {catAvatars.map((cat) => <figure key={cat.id} className="m-0 flex flex-col items-center gap-stack-xs">
      <CatAvatar cat={cat.id} size="2xl" alt={cat.name} />
      <figcaption className="text-center text-body-md">{cat.name}<span className="block text-body-sm text-text-secondary">{globals.locale === 'en' ? cat.description : cat.descriptionTh}</span></figcaption>
    </figure>)}
  </div>,
  play: async ({ canvas }) => {
    for (const cat of catAvatars) {
      const image = canvas.getByRole('img', { name: cat.name });
      await expect(image).toHaveAttribute('src', `/cat-avatars/${cat.file}`);
      await waitFor(() => expect((image as HTMLImageElement).naturalWidth).toBe(512));
    }
  },
};

export const Sizes: Story = {
  render: () => <div className="flex flex-wrap items-end gap-inline-md">{Object.entries(catAvatarSizes).map(([size, pixels]) => <figure key={size} className="m-0 flex flex-col items-center gap-stack-xs"><CatAvatar size={pixels} alt={`Marmalade ${pixels} px`} /><figcaption className="text-body-sm">{pixels} px</figcaption></figure>)}</div>,
};

export const Backgrounds: Story = {
  render: () => <div className="flex flex-wrap gap-inline-md">{Object.keys(catAvatarBackgrounds).map((background) => <figure key={background} className="m-0 flex flex-col items-center gap-stack-xs"><CatAvatar cat="calico" size="lg" background={background} /><figcaption className="text-body-sm">{background}</figcaption></figure>)}</div>,
};

export const BesideName: Story = {
  render: (_, { globals }) => <div className="flex items-center gap-inline-sm"><CatAvatar cat="british" /><span className="text-body-md">{globals.locale === 'en' ? 'Your profile' : 'โปรไฟล์ของคุณ'}</span></div>,
};
