import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import config, { baseConfig, createConfig, TAILWIND_FUNCTIONS } from '../index.js';

describe('@pongpakbn/prettier-config', () => {
  it('exports standard formatting defaults', () => {
    assert.equal(config.semi, true);
    assert.equal(config.singleQuote, true);
    assert.equal(config.trailingComma, 'all');
    assert.equal(config.printWidth, 100);
    assert.equal(baseConfig.tabWidth, 2);
  });

  it('supports explicit tailwind plugin wiring via createConfig', () => {
    const withTw = createConfig({ tailwind: true });
    assert.deepEqual(withTw.plugins, ['prettier-plugin-tailwindcss']);
    assert.deepEqual(withTw.tailwindFunctions, [...TAILWIND_FUNCTIONS]);

    const withoutTw = createConfig({ tailwind: false, printWidth: 120 });
    assert.equal(withoutTw.plugins, undefined);
    assert.equal(withoutTw.printWidth, 120);
  });
});
