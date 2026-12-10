import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import stylelint from 'stylelint';
import config from '../index.js';

const lint = async (code) => {
  const { results } = await stylelint.lint({ code, config, customSyntax: undefined });
  return results[0].warnings.map((w) => w.rule);
};

describe('@pongpakbn/stylelint-config', () => {
  it('accepts token-based CSS', async () => {
    const css = `
      .a { color: var(--wds-color-text-primary); background: var(--wds-color-surface-card); z-index: var(--wds-layer-modal); }
      .b { margin: 0; padding: var(--wds-space-inset-md); border: 1px solid var(--wds-color-border-subtle); z-index: auto; color: inherit; background: transparent; }
    `;
    assert.deepEqual(await lint(css), []);
  });

  it('rejects hex colors', async () => {
    assert.deepEqual(await lint('.a { color: #123456; }'), ['color-no-hex']);
    assert.deepEqual(await lint('.a { background: #fff; }'), ['color-no-hex']);
  });

  it('rejects color functions with literals', async () => {
    assert.deepEqual(await lint('.a { color: rgb(0 0 0); }'), ['function-disallowed-list']);
    assert.deepEqual(await lint('.a { color: hsl(10 20% 30%); }'), ['function-disallowed-list']);
    assert.deepEqual(await lint('.a { background: oklch(60% 0.1 200); }'), ['function-disallowed-list']);
  });

  it('rejects named colors', async () => {
    assert.deepEqual(await lint('.a { color: red; }'), ['color-named']);
    assert.deepEqual(await lint('.a { border: 1px solid blue; }'), ['color-named']);
  });

  it('rejects white/black once via color-named without duplicate warnings', async () => {
    assert.deepEqual(await lint('.a { background: white; }'), ['color-named']);
    assert.deepEqual(await lint('.a { color: black; }'), ['color-named']);
    assert.deepEqual(await lint('.a { border-color: white; fill: black; }'), ['color-named', 'color-named']);
  });

  it('rejects !important', async () => {
    assert.deepEqual(await lint('.a { margin: 0 !important; }'), ['declaration-no-important']);
  });

  it('rejects numeric z-index, allows tokens and auto', async () => {
    assert.deepEqual(await lint('.a { z-index: 9999; }'), ['declaration-property-value-disallowed-list']);
    assert.deepEqual(await lint('.a { z-index: -1; }'), ['declaration-property-value-disallowed-list']);
    assert.deepEqual(await lint('.a { z-index: 0; }'), ['declaration-property-value-disallowed-list']);
    assert.deepEqual(await lint('.a { z-index: var(--wds-layer-toast); }'), []);
    assert.deepEqual(await lint('.a { z-index: auto; }'), []);
  });

  it('honours a disable comment with a reason', async () => {
    assert.deepEqual(await lint('/* stylelint-disable-next-line color-no-hex -- logo artwork */\n.a { color: #123456; }'), []);
  });
});
