import { useState } from 'react';
import {
  edgeNumericValueToInput,
  parseEdgeNumericValue,
  type EdgeNumericValue,
} from '../types/graph';

interface EdgeValueInputProps {
  id: string;
  name: string;
  value?: EdgeNumericValue;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: EdgeNumericValue | undefined) => void;
}

export function EdgeValueInput({
  id,
  name,
  value,
  placeholder = 'e.g. 10 or \\infty',
  invalid = false,
  describedBy,
  onChange,
}: EdgeValueInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  const displayValue = focused ? draft : edgeNumericValueToInput(value);

  return (
    <input
      id={id}
      name={name}
      type="text"
      inputMode="decimal"
      placeholder={placeholder}
      value={displayValue}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onFocus={() => {
        setDraft(edgeNumericValueToInput(value));
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = parseEdgeNumericValue(draft);
        if (parsed.valid) {
          onChange(parsed.value);
        }
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        const parsed = parseEdgeNumericValue(next);
        if (parsed.valid) {
          onChange(parsed.value);
        }
      }}
      className={`w-full rounded-md border bg-white dark:bg-slate-800 px-2.5 py-1.5 text-sm font-mono text-slate-900 dark:text-slate-100 ${
        invalid
          ? 'border-rose-500 dark:border-rose-500'
          : 'border-slate-300 dark:border-slate-700'
      }`}
    />
  );
}
