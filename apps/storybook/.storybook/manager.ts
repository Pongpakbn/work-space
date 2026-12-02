// Storybook's own frame (sidebar, toolbar, panel) in the Workspace's look, so the docs read as part of the Workspace
// rather than a stock Storybook. The panel sits on the right: most stories have no controls, and a bottom panel took a
// third of the screen to say so.
import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

addons.setConfig({
  panelPosition: 'right',
  theme: create({
    base: 'light',
    brandTitle: 'Workspace Design System',
    brandUrl: 'https://wds-workspace.vercel.app/',
    brandImage: 'logos/workspace.webp',
    brandTarget: '_self',
    fontBase: '"Inter", "Noto Sans Thai", system-ui, sans-serif',
    colorSecondary: '#171717',
    appBorderRadius: 8,
  }),
});
