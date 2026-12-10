import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { RuleTester } from 'eslint';
import plugin, { rules } from '../src/index.js';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
});

const jsx = (cls) => `const a = <div className="${cls}" />;`;

describe('plugin metadata and recommended config', () => {
  it('matches package.json version and enables all rules in recommended', () => {
    assert.equal(plugin.meta.name, pkg.name);
    assert.equal(plugin.meta.version, pkg.version);
    for (const ruleName of Object.keys(rules)) {
      assert.equal(plugin.configs.recommended.rules[`wds/${ruleName}`], 'error');
    }
    assert.ok('no-custom-auth' in rules);
    assert.ok('no-emoji' in rules);
    assert.ok('no-deep-import' in rules);
  });
});

tester.run('no-arbitrary-values', rules['no-arbitrary-values'], {
  valid: [
    jsx('p-inset-md bg-surface-card'),
    jsx('grid-cols-[auto_1fr]'),
    jsx('w-[var(--wds-size-sidebar)]'),
    jsx('p-(--wds-card-padding-md)'),
    jsx('text-(length:--wds-typography-body-md-font-size)'),
    jsx('[color:var(--wds-color-text-primary)]'),
    jsx('[&>li+li]:border-t data-[state=open]:bg-surface-card'),
    '// wds-allow: fixed chart height\nconst a = <div className="h-[10rem]" />;',
    `const a = cn('p-inset-md', open && 'z-modal');`,
    `const btn = cva('p-inset-md', { variants: { size: { sm: 'p-inset-sm' } }, defaultVariants: { size: 'sm' } });`,
    `const card = tv({ base: 'bg-surface-card', slots: { header: 'p-inset-md' }, variants: { tone: { neutral: { header: 'text-text-primary' } } } });`,
  ],
  invalid: [
    { code: jsx('bg-[#123456]'), errors: [{ messageId: 'arbitrary' }] },
    { code: jsx('p-[13px] mt-2'), errors: [{ messageId: 'arbitrary' }] },
    { code: jsx('hover:w-[calc(100%-2rem)]'), errors: [{ messageId: 'arbitrary' }] },
    { code: jsx('[color:red]'), errors: [{ messageId: 'arbitrary' }] },
    { code: jsx('hover:[padding:13px]'), errors: [{ messageId: 'arbitrary' }] },
    { code: jsx('bg-(--custom-bg)'), errors: [{ messageId: 'arbitrary' }] },
    { code: `const a = cn('flex', active && 'h-[37px]');`, errors: [{ messageId: 'arbitrary' }] },
    { code: 'const a = <div className={`h-[10rem] ${x}`} />;', errors: [{ messageId: 'arbitrary' }] },
    {
      code: `const btn = cva('p-inset-md', { variants: { size: { sm: 'p-[11px]' } }, compoundVariants: [{ size: 'sm', class: 'h-[42px]' }] });`,
      errors: [{ messageId: 'arbitrary' }, { messageId: 'arbitrary' }],
    },
    {
      code: `const card = tv({ base: 'w-[300px]', slots: { header: 'p-[9px]' }, variants: { tone: { warn: { header: 'bg-[#ff0000]' } } }, compoundSlots: [{ slots: ['header'], className: 'm-[5px]' }] });`,
      errors: [
        { messageId: 'arbitrary' },
        { messageId: 'arbitrary' },
        { messageId: 'arbitrary' },
        { messageId: 'arbitrary' },
      ],
    },
  ],
});

tester.run('no-raw-scale-utilities', rules['no-raw-scale-utilities'], {
  valid: [jsx('z-modal duration-fast border border-border-subtle opacity-disabled'), jsx('wds-focus-ring'), jsx('p-4')],
  invalid: [
    { code: jsx('z-50'), errors: [{ messageId: 'raw' }] },
    { code: jsx('opacity-50'), errors: [{ messageId: 'raw' }] },
    { code: jsx('border-2'), errors: [{ messageId: 'raw' }] },
    { code: jsx('border-t-4 duration-300'), errors: [{ messageId: 'raw' }, { messageId: 'raw' }] },
    { code: jsx('focus:ring-2'), errors: [{ messageId: 'raw' }] },
    { code: jsx('md:-z-10'), errors: [{ messageId: 'raw' }] },
    { code: `const v = cva('flex', { variants: { open: { true: 'z-50' } } });`, errors: [{ messageId: 'raw' }] },
  ],
});

tester.run('no-dynamic-classnames', rules['no-dynamic-classnames'], {
  valid: [
    'const a = <div className={`flex ${open ? "p-inset-md" : "p-inset-sm"} gap-stack-sm`} />;',
    `const a = cn('flex', { sm: 'p-inset-sm', md: 'p-inset-md' }[size]);`,
    'const a = <div className="flex" data-x={`text-${x}`} />;',
    "// wds-allow: intentional dynamic class\nconst a = <div className={'text-' + size} />;",
  ],
  invalid: [
    { code: 'const a = <div className={`text-${size}`} />;', errors: [{ messageId: 'dynamic' }] },
    { code: 'const a = <div className={`flex ${c}-600`} />;', errors: [{ messageId: 'dynamic' }] },
    { code: "const a = cn('flex', `bg-${tone}-solid`);", errors: [{ messageId: 'dynamic' }] },
    { code: "const a = <div className={'text-' + size} />;", errors: [{ messageId: 'dynamic' }] },
    { code: "const a = <div className={customHelper('text-' + size)} />;", errors: [{ messageId: 'dynamic' }] },
  ],
});

tester.run('no-visual-override', rules['no-visual-override'], {
  valid: [
    `import { Button } from '@pongpakbn/ui'; const a = <Button className="mt-stack-md w-full text-center" />;`,
    `import * as UI from '@pongpakbn/ui'; const a = <UI.Button className="mt-stack-md w-full" />;`,
    `import * as UI from '@pongpakbn/ui'; const a = <UI.Stack className="bg-surface-card" />;`,
    `import { Button } from './mine'; const a = <Button className="bg-surface-card" />;`,
    `import { Stack } from '@pongpakbn/ui'; const a = <Stack className="bg-surface-card rounded-container-md" />;`,
    `import { Card } from '@pongpakbn/ui'; const a = <Card className="p-0 flex-1" />;`,
    `import { Button } from '@pongpakbn/ui'; const a = <div className="bg-surface-card" />;`,
    `import { Card } from '@pongpakbn/ui';\n// wds-allow: marketing hero\nconst a = <Card className="bg-action-primary-default" />;`,
    `import { Button } from '@pongpakbn/ui';\n// wds-allow: hero button\nconst a = <Button\n  variant="primary"\n  size="lg"\n  className="bg-action-primary-default"\n/>;`,
  ],
  invalid: [
    { code: `import { Button } from '@pongpakbn/ui'; const a = <Button className="bg-action-danger-default" />;`, errors: [{ messageId: 'override' }] },
    { code: `import * as UI from '@pongpakbn/ui'; const a = <UI.Button className="bg-action-danger-default" />;`, errors: [{ messageId: 'override' }] },
    { code: `import { Card } from '@pongpakbn/ui'; const a = <Card className="rounded-pill shadow-modal mt-stack-sm" />;`, errors: [{ messageId: 'override' }, { messageId: 'override' }] },
    { code: `import { Button as B } from '@pongpakbn/ui'; const a = <B className="text-text-brand font-bold" />;`, errors: [{ messageId: 'override' }, { messageId: 'override' }] },
    { code: `import { Badge } from '@pongpakbn/ui'; const a = <Badge className={cond ? 'border-2' : ''} />;`, errors: [{ messageId: 'override' }] },
    { code: `import { Card } from '@pongpakbn/ui'; const a = <Card className="from-surface-card divide-y accent-action-primary-default caret-text-primary decoration-border-subtle" />;`, errors: [{ messageId: 'override' }, { messageId: 'override' }, { messageId: 'override' }, { messageId: 'override' }, { messageId: 'override' }] },
  ],
});

tester.run('color-utility-role', rules['color-utility-role'], {
  valid: [
    jsx('bg-surface-card text-text-primary border-border-subtle bg-action-primary-default'),
    jsx('text-center border-t border'),
    `const v = cva('bg-surface-card', { variants: { tone: { neutral: 'text-text-primary' } }, defaultVariants: { tone: 'neutral' } });`,
  ],
  invalid: [
    { code: jsx('bg-blue-600'), errors: [{ messageId: 'raw' }] },
    { code: jsx('text-gray-500 hover:text-black'), errors: [{ messageId: 'raw' }, { messageId: 'raw' }] },
    { code: jsx('bg-white border-red-200'), errors: [{ messageId: 'raw' }, { messageId: 'raw' }] },
    { code: jsx('bg-slate-900/50'), errors: [{ messageId: 'raw' }] },
    { code: jsx('bg-blue-600/[0.5]'), errors: [{ messageId: 'raw' }] },
    { code: jsx('ring-offset-white ring-offset-blue-500'), errors: [{ messageId: 'raw' }, { messageId: 'raw' }] },
    { code: `const v = tv({ variants: { tone: { warn: 'bg-amber-500' } } });`, errors: [{ messageId: 'raw' }] },
  ],
});

tester.run('no-outline-none', rules['no-outline-none'], {
  valid: [
    jsx('wds-focus-ring outline-none'),
    jsx('outline-none focus-visible:outline-2'),
    jsx('focus-visible:ring-2 outline-none'),
    jsx('flex'),
    `const a = cn('outline-none', 'wds-focus-ring');`,
    `const a = <button className={cn('outline-none', active && 'wds-focus-ring')} />;`,
    'const a = <button className={`outline-none ${x} wds-focus-ring`} />;',
  ],
  invalid: [
    { code: jsx('outline-none'), errors: [{ messageId: 'outline' }] },
    { code: jsx('focus:outline-none px-inset-md'), errors: [{ messageId: 'outline' }] },
    { code: jsx('outline-0'), errors: [{ messageId: 'outline' }] },
    { code: jsx('outline-none focus-visible:ring-0'), errors: [{ messageId: 'outline' }] },
    { code: jsx('outline-none focus-visible:outline-transparent'), errors: [{ messageId: 'outline' }] },
    { code: `const a = cn('outline-none', 'px-inset-md');`, errors: [{ messageId: 'outline' }] },
  ],
});

tester.run('no-custom-auth', rules['no-custom-auth'], {
  valid: [
    `import { createAuthRouteHandler } from '@pongpakbn/auth/next'; const h = createAuthRouteHandler(config);`,
    `supabase.from('items').select('*');`,
    `// wds-allow: workspace hub login implementation\nsupabase.auth.signInWithPassword({ email, password });`,
  ],
  invalid: [
    { code: `supabase.auth.signInWithPassword({ email, password });`, errors: [{ messageId: 'customAuth' }] },
    { code: `client.auth.signUp({ email, password });`, errors: [{ messageId: 'customAuth' }] },
    { code: `getSupabase().auth.resetPasswordForEmail(email);`, errors: [{ messageId: 'customAuth' }] },
    { code: `supabase?.auth?.signInWithOtp({ email });`, errors: [{ messageId: 'customAuth' }] },
    { code: `const { auth } = supabase; auth.signInWithPassword({ email, password });`, errors: [{ messageId: 'customAuth' }] },
  ],
});

tester.run('no-emoji', rules['no-emoji'], {
  valid: [
    `const a = <p>Hello World 123</p>;`,
    `const a = <p>Copyright \u00A9 2026 Workspace \u2014 Thai: \u0E2A\u0E27\u0E31\u0E2A\u0E14\u0E35</p>;`,
    `const label = 'Status: active -> ready';`,
    `// wds-allow: external API test vector\nconst sample = '\u{1F600}';`,
  ],
  invalid: [
    { code: `const a = <p>Done \u2705</p>;`, errors: [{ messageId: 'emoji' }] },
    { code: `const msg = 'Launch \u{1F680}';`, errors: [{ messageId: 'emoji' }] },
    { code: 'const msg = `Alert \u26A0\uFE0F ${name}`;', errors: [{ messageId: 'emoji' }] },
    { code: `const a = <Button label="Failed \u274C" />;`, errors: [{ messageId: 'emoji' }] },
    { code: `const flag = '\u{1F1F9}\u{1F1ED}';`, errors: [{ messageId: 'emoji' }] },
  ],
});

tester.run('no-deep-import', rules['no-deep-import'], {
  valid: [
    `import { Button } from '@pongpakbn/ui';`,
    `import { createAuthRouteHandler } from '@pongpakbn/auth/next';`,
    `import '@pongpakbn/tokens/preset/mono.css';`,
    `import { helper } from './src/helper';`,
    `// wds-allow: temporary migration shim\nimport { x } from '@pongpakbn/ui/src/button';`,
  ],
  invalid: [
    { code: `import { Button } from '@pongpakbn/ui/src/components/button';`, errors: [{ messageId: 'deepImport' }] },
    { code: `import { verifyJwt } from '@pongpakbn/auth/dist/next/jwt.js';`, errors: [{ messageId: 'deepImport' }] },
    { code: `export { Button } from '@pongpakbn/ui/src/index';`, errors: [{ messageId: 'deepImport' }] },
    { code: `export * from '@pongpakbn/tokens/dist/ts/index.js';`, errors: [{ messageId: 'deepImport' }] },
    { code: `const m = import('@pongpakbn/ui/dist/index.js');`, errors: [{ messageId: 'deepImport' }] },
    { code: `const m = require('@pongpakbn/ui/src/button');`, errors: [{ messageId: 'deepImport' }] },
  ],
});
