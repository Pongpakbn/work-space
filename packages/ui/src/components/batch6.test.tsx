// Batch 6: components promoted from a product (vaultessed) — SectionCard, ActionMenu, FileDropzone,
// SignedAmount, UsageMeter.
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WdsProvider } from '../i18n/provider.js';
import { expectNoAxeViolations } from '../test/axe.js';
import { SectionCard, SectionCardLink } from './section-card.js';
import { ActionMenu } from './action-menu.js';
import { FileDropzone, formatFileSize } from './file-dropzone.js';
import { SignedAmount } from './signed-amount.js';
import { UsageMeter, usageTone } from './usage-meter.js';
import { Field } from './field.js';

describe('SectionCard', () => {
  it('is a region named by its title, with the action on the header row', async () => {
    const { container } = render(
      <SectionCard title="บิลที่ใกล้ถึงกำหนด" description="ต้องจ่ายใน 14 วัน" action={<SectionCardLink href="/bills" />}>
        <p>เนื้อหา</p>
      </SectionCard>,
    );
    expect(screen.getByRole('region', { name: 'บิลที่ใกล้ถึงกำหนด' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'ดูทั้งหมด' })).toHaveAttribute('href', '/bills');
    expect(screen.getByText('ต้องจ่ายใน 14 วัน')).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it('localizes the default link text and takes a router link component', () => {
    const RouterLink = ({ href, children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => <a data-router href={href} {...rest}>{children}</a>;
    render(<WdsProvider lang="en"><SectionCardLink href="/x" as={RouterLink} /></WdsProvider>);
    const link = screen.getByRole('link', { name: 'View all' });
    expect(link).toHaveAttribute('data-router');
  });

  it('uses the requested heading level', () => {
    render(<SectionCard title="Goals" titleAs="h3">x</SectionCard>);
    expect(screen.getByRole('heading', { level: 3, name: 'Goals' })).toBeInTheDocument();
  });
});

describe('ActionMenu', () => {
  it('opens from a labelled trigger, lists destructive items last, and runs the chosen action', async () => {
    const onEdit = vi.fn(), onDelete = vi.fn();
    render(<ActionMenu label="ตัวเลือกของบิล Netflix" items={[{ label: 'ลบ', destructive: true, onSelect: onDelete }, { label: 'แก้ไข', onSelect: onEdit }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'ตัวเลือกของบิล Netflix' }));
    const items = screen.getAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual(['แก้ไข', 'ลบ']);
    expect(screen.getByRole('separator')).toBeInTheDocument();
    await userEvent.click(items[0]);
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('does not bubble the trigger click to a clickable row', async () => {
    const onRow = vi.fn();
    render(<div onClick={onRow}><ActionMenu label="More" items={[{ label: 'Edit', onSelect: () => {} }]} /></div>);
    await userEvent.click(screen.getByRole('button', { name: 'More' }));
    expect(onRow).not.toHaveBeenCalled();
  });
});

describe('FileDropzone', () => {
  const pdf = new File(['%PDF'], 'statement.pdf', { type: 'application/pdf' });

  it('keeps a real, labelled file input and reports a picked file', async () => {
    const onFileChange = vi.fn();
    const { container } = render(<Field label="ไฟล์ PDF"><FileDropzone accept=".pdf" file={null} onFileChange={onFileChange} hint="PDF ไม่เกิน 20 MB" /></Field>);
    const input = screen.getByLabelText('ไฟล์ PDF') as HTMLInputElement;
    expect(input.type).toBe('file');
    expect(input.accept).toBe('.pdf');
    expect(screen.getByText('ลากไฟล์มาวางที่นี่ หรือคลิกเพื่อเลือกไฟล์')).toBeInTheDocument();
    await userEvent.upload(input, pdf);
    expect(onFileChange).toHaveBeenCalledWith(pdf);
    await expectNoAxeViolations(container);
  });

  it('accepts a dropped file and shows the chosen file with its size', () => {
    const onFileChange = vi.fn();
    const { rerender } = render(<FileDropzone id="f" file={null} onFileChange={onFileChange} />);
    const zone = document.querySelector('[data-slot="file-dropzone"]')!;
    fireEvent.dragOver(zone, { dataTransfer: { files: [pdf] } });
    expect(zone).toHaveAttribute('data-dragging', 'true');
    fireEvent.drop(zone, { dataTransfer: { files: [pdf] } });
    expect(onFileChange).toHaveBeenCalledWith(pdf);
    rerender(<FileDropzone id="f" file={pdf} onFileChange={onFileChange} />);
    expect(screen.getByText('statement.pdf')).toBeInTheDocument();
    expect(screen.getByText(/คลิกหรือลากไฟล์ใหม่มาวางเพื่อเปลี่ยน/)).toBeInTheDocument();
  });

  it('ignores drops while disabled', () => {
    const onFileChange = vi.fn();
    render(<FileDropzone id="f" file={null} onFileChange={onFileChange} disabled />);
    fireEvent.drop(document.querySelector('[data-slot="file-dropzone"]')!, { dataTransfer: { files: [pdf] } });
    expect(onFileChange).not.toHaveBeenCalled();
  });

  it('formats sizes', () => {
    expect(formatFileSize(820 * 1024, 'en-GB')).toBe('820 KB');
    expect(formatFileSize(1.44 * 1024 * 1024, 'en-GB')).toBe('1.4 MB');
    expect(formatFileSize(10, 'en-GB')).toBe('1 KB');
  });
});

describe('SignedAmount', () => {
  it('shows a true minus and the currency, and reads the direction in words', () => {
    render(<SignedAmount amount={120} sign="-" currency="THB" />);
    const el = document.querySelector('[data-slot="signed-amount"]')!;
    expect(el.querySelector('[aria-hidden="true"]')?.textContent).toBe('−฿120.00');
    expect(el.querySelector('.sr-only')?.textContent).toMatch(/^ลบ 120 /);
    expect(el).toHaveAttribute('data-direction', '-');
  });

  it('takes the sign from the number in auto mode and never shows minus zero', () => {
    const { rerender } = render(<SignedAmount amount={-31.17} currency="THB" />);
    expect(document.querySelector('[aria-hidden="true"]')?.textContent).toBe('−฿31.17');
    rerender(<SignedAmount amount={-0.001} currency="THB" />);
    expect(document.querySelector('[aria-hidden="true"]')?.textContent).toBe('฿0.00');
    expect(document.querySelector('[data-slot="signed-amount"]')).toHaveAttribute('data-direction', 'none');
  });

  it('localizes and colours by direction when asked', () => {
    render(<WdsProvider lang="en"><SignedAmount amount={1200} sign="+" currency="THB" colored /></WdsProvider>);
    const el = document.querySelector('[data-slot="signed-amount"]')!;
    expect(el.querySelector('.sr-only')?.textContent).toMatch(/^plus 1,200 /);
    expect(el.className).toContain('text-feedback-success-foreground');
  });

  it('takes the currency from WdsProvider when it is not given one', () => {
    render(<WdsProvider lang="en" currency="USD"><SignedAmount amount={49} sign="-" /></WdsProvider>);
    expect(document.querySelector('[aria-hidden="true"]')?.textContent).toBe('−US$49.00');
  });

  it('has no built-in currency: without one it is a plain signed number', () => {
    render(<SignedAmount amount={1200} sign="+" />);
    const el = document.querySelector('[data-slot="signed-amount"]')!;
    expect(el.querySelector('[aria-hidden="true"]')?.textContent).toBe('+1,200.00');
    expect(el.querySelector('.sr-only')?.textContent).toBe('บวก 1,200');
  });
});

describe('UsageMeter', () => {
  it('uses the brand fill under the warning threshold and a borderless subtle track', () => {
    render(<UsageMeter label="Quota" value={20} max={100} />);
    expect(document.querySelector('[data-slot="usage-meter"]')).toHaveAttribute('data-tone', 'brand');
    const track = screen.getByRole('progressbar', { name: 'Quota' });
    expect(track).toHaveClass('bg-background-subtle');
    expect(track.className).not.toMatch(/ring|border|outline/);
    expect(track.firstElementChild).toHaveClass('bg-action-primary-default');
  });

  it('shows the true percentage past the limit while the bar stays full', async () => {
    const { container } = render(<UsageMeter label="อาหาร" value={1120} max={1000} />);
    expect(screen.getByText('112%')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'อาหาร' });
    expect(bar).toHaveAttribute('aria-valuenow', '1000');
    expect(bar).toHaveAttribute('aria-valuetext', '112%');
    expect(document.querySelector('[data-slot="usage-meter"]')).toHaveAttribute('data-tone', 'danger');
    await expectNoAxeViolations(container);
  });

  it('moves tone at the thresholds and draws nothing for negative use', () => {
    expect(usageTone(0.5)).toBe('brand');
    expect(usageTone(0.8)).toBe('warning');
    expect(usageTone(1)).toBe('warning');
    expect(usageTone(1.01)).toBe('danger');
    render(<UsageMeter label="refund" value={-50} max={100} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  });
});
