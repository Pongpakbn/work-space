// Every story runs as a real-browser test (Chromium via Playwright): render + play function + axe,
// including color-contrast on actual pixels, which jsdom can't do. One Vitest project per
// brand × mode × language, so a contrast, behavior or translation bug in any combination fails the run.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';
import { brands, modes } from '@pongpakbn/tokens';

const dirname = path.dirname(fileURLToPath(import.meta.url));
// Every brand × mode × language (th, en): 16 projects, plus compact density and increased contrast coverage.
const themes = [
  ...brands.flatMap((b) => modes.flatMap((m) => ['th', 'en'].map((l) => `${b}/${m}/${l}`))),
  'mono/light/th/compact/standard',
  'mono/dark/en/compact/standard',
  'mono/light/th/comfortable/more',
  'mono/dark/en/comfortable/more',
];

export default defineConfig({
  test: {
    projects: themes.map((theme) => ({
      extends: true,
      plugins: [storybookTest({ configDir: path.join(dirname, '.storybook') })],
      define: { __WDS_TEST_THEME__: JSON.stringify(theme) },
      test: {
        name: theme,
        browser: {
          enabled: true,
          headless: true,
          provider: playwright(),
          instances: [{ browser: 'chromium' }],
        },
      },
    })),
  },
});
