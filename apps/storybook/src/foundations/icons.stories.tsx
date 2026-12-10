// Icon gallery, generated from @pongpakbn/icons' manifest. Search, pick a size, click to copy the import.
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect } from 'storybook/test';
import { iconNames, icons, type IconSize } from '@pongpakbn/icons';
import { Button, Card, EmptyState, SegmentedControl } from '@pongpakbn/ui';
import { useT } from '../../../../packages/ui/src/test/story-i18n.js';

const meta = { title: 'Foundations/Icons', parameters: { docs: { disable: true }, controls: { disable: true }, actions: { disable: true } }, tags: ['!autodocs'] } satisfies Meta;
export default meta;

const pascal = (s: string) => s.replace(/(^|-)(\w)/g, (_, __, c: string) => c.toUpperCase());

function Gallery() {
  const t = useT();
  const [query, setQuery] = useState('');
  const [size, setSize] = useState<IconSize>('lg');
  const [copied, setCopied] = useState('');
  const shown = iconNames.filter((n) => n.includes(query.trim().toLowerCase()));

  return (
    <div className="flex flex-col gap-stack-md">
      <p className="max-w-prose text-body-md text-text-secondary">
        {t(
          `${iconNames.length} ไอคอนเส้นบนกริด 24px เส้นหนา 1.75px ใช้สีจาก currentColor ขนาดจาก token size.icon.* ไอคอนตกแต่งจะ aria-hidden อัตโนมัติ ถ้าไอคอนสื่อความหมายเองให้ใส่ label`,
          `${iconNames.length} line icons on a 24px grid, 1.75px stroke, colored by currentColor, sized by size.icon.* tokens. Decorative by default (aria-hidden); pass label when the icon alone carries meaning.`,
        )}
      </p>
      <div className="flex flex-wrap items-end gap-inline-md">
        <label className="flex flex-col gap-stack-xs">
          <span className="text-label-md">{t('ค้นหาไอคอน', 'Search icons')}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="chevron, alert…"
            className="wds-focus-ring h-control-md rounded-control-md border border-control-border bg-control-background px-inline-md text-body-md text-text-primary placeholder:text-control-placeholder"
          />
        </label>
        <SegmentedControl<IconSize>
          aria-label={t('ขนาด', 'Size')}
          value={size}
          onValueChange={setSize}
          variant="solid"
          options={[
            { value: 'sm', label: 'sm' },
            { value: 'md', label: 'md' },
            { value: 'lg', label: 'lg' },
          ]}
        />
      </div>
      <p aria-live="polite" className="min-h-icon-md text-caption text-text-secondary">
        {copied && t(`คัดลอก ${copied} แล้ว`, `Copied ${copied}`)}
      </p>
      {shown.length === 0 ? (
        <Card variant="outlined">
          <EmptyState
            variant="no-results"
            size="sm"
            title={t('ไม่พบไอคอนที่ตรงกัน', 'No matching icons')}
            description={t('ลองค้นหาด้วยคำอื่น', 'Try a different keyword.')}
            primaryAction={<Button variant="secondary" onClick={() => setQuery('')}>{t('ล้างการค้นหา', 'Clear search')}</Button>}
          />
        </Card>
      ) : (
        <ul className="grid grid-cols-2 gap-inline-sm sm:grid-cols-4 lg:grid-cols-6">
          {shown.map((name) => {
            const Icon = icons[name];
            const component = `${pascal(name)}Icon`;
            return (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(`import { ${component} } from '@pongpakbn/icons';`)
                      .then(() => setCopied(component))
                      .catch(() => {});
                  }}
                  className="wds-focus-ring flex w-full flex-col items-center gap-stack-xs rounded-control-md border border-border-subtle bg-surface-card p-inset-sm text-text-primary hover:bg-interactive-hover"
                >
                  <Icon size={size} />
                  <span className="font-mono text-caption text-text-secondary">{name}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export const Icons: StoryObj = {
  render: () => <Gallery />,
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getAllByRole('listitem')).toHaveLength(iconNames.length);
    await userEvent.type(canvas.getByRole('searchbox'), 'chevron');
    const expectedChevronCount = iconNames.filter((n) => n.includes('chevron')).length;
    await expect(canvas.getAllByRole('listitem')).toHaveLength(expectedChevronCount);
  },
};
