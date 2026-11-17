import { describe, it } from 'node:test';
import { RuleTester } from 'eslint';
import { rules } from '../src/index.js';

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } },
});

const jsx = (cls) => `const a = <div className="${cls}" />;`;

tester.run('no-arbitrary-values', rules['no-arbitrary-values'], {
  valid: [
    jsx('p-inset-md bg-surface-card'),
    jsx('grid-cols-[auto_1fr]'),
    jsx('w-[var(--wds-size-sidebar)]'),
    jsx('p-(--wds-card-padding-md)'),
    jsx('[&>li+li]:border-t data-[state=open]:bg-surface-card'),
    '// wds-allow: fixed chart height\nconst a = <div className="h-[10rem]" />;',
    `const a = cn('p-inset-md', open && 'z-modal');`,
  ],
  invalid: [
    { code: jsx('bg-[#123456]'), errors: [{ messageId: 'arbitrary' }] },
    { code: jsx('p-[13px] mt-2'), errors: [{ messageId: 'arbitrary' }] },
    { code: jsx('hover:w-[calc(100%-2rem)]'), errors: [{ messageId: 'arbitrary' }] },
    { code: `const a = cn('flex', active && 'h-[37px]');`, errors: [{ messageId: 'arbitrary' }] },
    { code: 'const a = <div className={`h-[10rem] ${x}`} />;', errors: [{ messageId: 'arbitrary' }] },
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
  ],
});

tester.run('no-dynamic-classnames', rules['no-dynamic-classnames'], {
  valid: [
    'const a = <div className={`flex ${open ? "p-inset-md" : "p-inset-sm"} gap-stack-sm`} />;',
    `const a = cn('flex', { sm: 'p-inset-sm', md: 'p-inset-md' }[size]);`,
    'const a = <div className="flex" data-x={`text-${x}`} />;',
  ],
  invalid: [
    { code: 'const a = <div className={`text-${size}`} />;', errors: [{ messageId: 'dynamic' }] },
    { code: 'const a = <div className={`flex ${c}-600`} />;', errors: [{ messageId: 'dynamic' }] },
    { code: "const a = cn('flex', `bg-${tone}-solid`);", errors: [{ messageId: 'dynamic' }] },
    { code: "const a = <div className={'text-' + size} />;", errors: [{ messageId: 'dynamic' }] },
  ],
});

tester.run('no-visual-override', rules['no-visual-override'], {
  valid: [
    `import { Button } from '@pongpakbn/ui'; const a = <Button className="mt-stack-md w-full text-center" />;`,
    `import { Button } from './mine'; const a = <Button className="bg-surface-card" />;`,
    `import { Stack } from '@pongpakbn/ui'; const a = <Stack className="bg-surface-card rounded-container-md" />;`,
    `import { Card } from '@pongpakbn/ui'; const a = <Card className="p-0 flex-1" />;`,
    `import { Button } from '@pongpakbn/ui'; const a = <div className="bg-surface-card" />;`,
    `import { Card } from '@pongpakbn/ui';\n// wds-allow: marketing hero\nconst a = <Card className="bg-action-primary-default" />;`,
  ],
  invalid: [
    { code: `import { Button } from '@pongpakbn/ui'; const a = <Button className="bg-action-danger-default" />;`, errors: [{ messageId: 'override' }] },
    { code: `import { Card } from '@pongpakbn/ui'; const a = <Card className="rounded-pill shadow-modal mt-stack-sm" />;`, errors: [{ messageId: 'override' }, { messageId: 'override' }] },
    { code: `import { Button as B } from '@pongpakbn/ui'; const a = <B className="text-text-brand font-bold" />;`, errors: [{ messageId: 'override' }, { messageId: 'override' }] },
    { code: `import { Badge } from '@pongpakbn/ui'; const a = <Badge className={cond ? 'border-2' : ''} />;`, errors: [{ messageId: 'override' }] },
  ],
});

tester.run('color-utility-role', rules['color-utility-role'], {
  valid: [jsx('bg-surface-card text-text-primary border-border-subtle bg-action-primary-default'), jsx('text-center border-t border')],
  invalid: [
    { code: jsx('bg-blue-600'), errors: [{ messageId: 'raw' }] },
    { code: jsx('text-gray-500 hover:text-black'), errors: [{ messageId: 'raw' }, { messageId: 'raw' }] },
    { code: jsx('bg-white border-red-200'), errors: [{ messageId: 'raw' }, { messageId: 'raw' }] },
    { code: jsx('bg-slate-900/50'), errors: [{ messageId: 'raw' }] },
  ],
});

tester.run('no-outline-none', rules['no-outline-none'], {
  valid: [
    jsx('wds-focus-ring outline-none'),
    jsx('outline-none focus-visible:outline-2'),
    jsx('focus-visible:ring-2 outline-none'),
    jsx('flex'),
  ],
  invalid: [
    { code: jsx('outline-none'), errors: [{ messageId: 'outline' }] },
    { code: jsx('focus:outline-none px-inset-md'), errors: [{ messageId: 'outline' }] },
    { code: jsx('outline-0'), errors: [{ messageId: 'outline' }] },
  ],
});
