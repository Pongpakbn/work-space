'use client';
// AmountInput — contract: docs/architecture/05 §AmountInput. Generic quantity entry, no domain rules.
// Value is a DECIMAL STRING ("1234.50"), never a float. inputmode="decimal" (not type=number).
// Grouping is shown on blur and ignored on paste. The currency name joins the accessible description.
import { useId, useMemo, useState } from 'react';
import { useWdsI18n } from '../i18n/provider.js';
import { Input, type InputProps } from './input.js';

export interface AmountInputProps extends Omit<InputProps, 'value' | 'defaultValue' | 'onChange' | 'type' | 'inputMode' | 'prefix'> {
  value: string;
  onValueChange: (change: { value: string; formatted: string }) => void;
  /** ISO 4217 code, e.g. "THB". Shows the narrow symbol as a prefix. */
  currency?: string;
  /** Unit suffix when not a currency, e.g. "kg". */
  unit?: string;
  /** Decimal places allowed (default 2). */
  decimalScale?: number;
  allowNegative?: boolean;
}

export function AmountInput({ value, onValueChange, currency, unit, decimalScale = 2, allowNegative = false, onFocus, onBlur, ...props }: AmountInputProps) {
  const { locale } = useWdsI18n();
  const [focused, setFocused] = useState(false);
  const currencyId = useId();

  const fmt = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: decimalScale, maximumFractionDigits: decimalScale }), [locale, decimalScale]);
  const symbol = useMemo(() => {
    if (!currency) return undefined;
    const parts = new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0);
    return parts.find((p) => p.type === 'currency')?.value;
  }, [currency, locale]);
  const currencyName = useMemo(() => (currency ? new Intl.DisplayNames([locale], { type: 'currency' }).of(currency) : undefined), [currency, locale]);

  // Intl.NumberFormat accepts numeric strings (no float rounding for typical amounts).
  const formatted = value === '' || value === '-' ? value : fmt.format(value as unknown as number);
  const pattern = new RegExp(`^${allowNegative ? '-?' : ''}\\d*${decimalScale > 0 ? `(\\.\\d{0,${decimalScale}})?` : ''}$`);

  return (
    <>
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        prefix={symbol && <span aria-hidden="true">{symbol}</span>}
        suffix={unit}
        describedBy={currencyName ? currencyId : undefined}
        className={['tabular-nums', props.className].filter(Boolean).join(' ')}
        value={focused ? value : formatted}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        onChange={(e) => {
          // Strip grouping separators and spaces (paste "1,234.50"), keep digits, one dot, optional minus.
          const raw = e.target.value.replace(/[,\s ]/g, '');
          if (!pattern.test(raw)) return;
          onValueChange({ value: raw, formatted: raw === '' || raw === '-' ? raw : fmt.format(raw as unknown as number) });
        }}
      />
      {currencyName && <span id={currencyId} className="sr-only">{currencyName}</span>}
    </>
  );
}
