import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Tabs, TabsList, TabsTrigger } from './tabs.js';
import { Drawer, DrawerContent, DrawerTitle } from './dialog.js';
import { WdsProvider } from '../i18n/provider.js';

// Regression tests for issues found while migrating a real app (see .changeset/ui-polish-tabs-drawer-type-icons.md).

describe('Tabs underline', () => {
  it('TabsList does not scroll vertically (overflow-x-auto alone makes the other axis auto, and the 1px underline border overflowed)', () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="หมวด">
          <TabsTrigger value="a">ประโยค</TabsTrigger>
          <TabsTrigger value="b">คำศัพท์</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    const list = screen.getByRole('tablist');
    expect(list.className).toContain('overflow-x-auto');
    expect(list.className).toContain('overflow-y-hidden');
  });
});

describe('Drawer edges are overridable', () => {
  // tailwind-merge doesn't treat top-* / bottom-* as overriding an earlier inset-y-*, so the right/left drawers set top-0 bottom-0 instead.
  it('a consumer top/bottom class replaces the default edge instead of fighting inset-y-0', () => {
    render(
      <WdsProvider lang="th">
        <Drawer open>
          <DrawerContent side="right" className="top-auto bottom-4 h-auto" aria-describedby={undefined}>
            <DrawerTitle>ตัวอย่าง</DrawerTitle>
          </DrawerContent>
        </Drawer>
      </WdsProvider>,
    );
    const cls = screen.getByRole('dialog').className.split(/\s+/);
    expect(cls).toContain('top-auto');
    expect(cls).toContain('bottom-4');
    expect(cls).not.toContain('top-0');
    expect(cls).not.toContain('bottom-0');
    expect(cls).not.toContain('inset-y-0');
    expect(cls).toContain('end-0');
  });
});

// ── batch 2: Slider, Kbd, SegmentedControl scrollable ─────────────────────────
import { useState } from 'react';
import userEvent from '@testing-library/user-event';
import { Slider } from './slider.js';
import { Kbd } from './kbd.js';
import { SegmentedControl } from './segmented-control.js';
import { expectNoAxeViolations } from '../test/axe.js';

function ControlledSlider() {
  const [v, setV] = useState([30]);
  return <Slider label="ระดับเสียง" value={v} onValueChange={setV} showValue formatValue={(n) => `${n}%`} />;
}

describe('Slider', () => {
  it('is a named slider; arrow keys change the value and the shown value follows', async () => {
    const user = userEvent.setup();
    render(<ControlledSlider />);
    const thumb = screen.getByRole('slider', { name: 'ระดับเสียง' });
    expect(thumb).toHaveAttribute('aria-valuenow', '30');
    expect(screen.getByText('30%')).toBeInTheDocument();
    thumb.focus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(thumb).toHaveAttribute('aria-valuenow', '32');
    expect(screen.getByText('32%')).toBeInTheDocument();
    await user.keyboard('{Home}');
    expect(thumb).toHaveAttribute('aria-valuenow', '0');
  });

  it('range: two thumbs, value shown as "a–b"', () => {
    render(<Slider label="ช่วงราคา" defaultValue={[20, 80]} showValue />);
    expect(screen.getAllByRole('slider')).toHaveLength(2);
    expect(screen.getByText('20–80')).toBeInTheDocument();
  });

  it('disabled slider cannot be changed', async () => {
    const user = userEvent.setup();
    render(<Slider label="ความสว่าง" defaultValue={[50]} disabled />);
    const thumb = screen.getByRole('slider', { name: 'ความสว่าง' });
    thumb.focus();
    await user.keyboard('{ArrowRight}');
    expect(thumb).toHaveAttribute('aria-valuenow', '50');
  });

  it('has no axe violations', async () => {
    const { container } = render(<Slider label="ระดับเสียง" defaultValue={[40]} />);
    await expectNoAxeViolations(container);
  });
});

describe('Kbd', () => {
  it('renders a kbd element with the key text', () => {
    render(<p>ค้นหา <Kbd>/</Kbd></p>);
    expect(screen.getByText('/').tagName).toBe('KBD');
  });
});

describe('SegmentedControl scrollable', () => {
  it('scrolls horizontally and segments do not shrink when there are many options', () => {
    const langs = ['en', 'ja', 'ko', 'zh', 'id', 'de', 'fr'].map((v) => ({ value: v, label: v.toUpperCase() }));
    const { container } = render(<SegmentedControl aria-label="ภาษา" options={langs} defaultValue="ja" scrollable />);
    expect(container.querySelector('[data-slot="segmented-control"]')?.className).toContain('overflow-x-auto');
    expect(container.querySelector('[data-slot="segmented-control-item"]')?.className).toContain('shrink-0');
  });
});
