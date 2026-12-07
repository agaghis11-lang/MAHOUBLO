import React, { useEffect, useRef, useState } from 'react';
import { Calendar } from 'lucide-react';
import {
  formatDateFr,
  maskFrenchDateInput,
  parseFrenchDateToIso,
} from '../utils/dateFormat';

interface FrenchDateInputProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  ariaLabel?: string;
  required?: boolean;
  className?: string;
  wrapperClassName?: string;
  placeholder?: string;
}

export const FrenchDateInput: React.FC<FrenchDateInputProps> = ({
  id,
  value,
  onChange,
  ariaLabel,
  required = false,
  className = 'min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-800',
  wrapperClassName = 'relative flex items-center',
  placeholder = 'jj/mm/aaaa',
}) => {
  const [textValue, setTextValue] = useState<string>(() => formatDateFr(value, ''));
  const nativePickerRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTextValue(formatDateFr(value, ''));
  }, [value]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (!raw.trim()) {
      setTextValue('');
      if (!required) {
        onChange('');
      }
      return;
    }

    const masked = maskFrenchDateInput(raw);
    setTextValue(masked);

    const parsedIso = parseFrenchDateToIso(masked);
    if (parsedIso) {
      onChange(parsedIso);
    }
  };

  const handleBlur = () => {
    if (!textValue.trim()) {
      if (required && value) {
        setTextValue(formatDateFr(value, ''));
      }
      return;
    }
    const parsedIso = parseFrenchDateToIso(textValue);
    if (parsedIso) {
      onChange(parsedIso);
      setTextValue(formatDateFr(parsedIso, ''));
    } else {
      setTextValue(formatDateFr(value, ''));
    }
  };

  const openPicker = () => {
    const el = nativePickerRef.current;
    if (!el) return;
    const pickerEl = el as HTMLInputElement & { showPicker?: () => void };
    if (typeof pickerEl.showPicker === 'function') {
      try {
        pickerEl.showPicker();
        return;
      } catch {
        // Fallback if browser blocks showPicker
      }
    }
    el.focus();
    el.click();
  };

  return (
    <div className={wrapperClassName}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        maxLength={10}
        required={required}
        aria-label={ariaLabel}
        placeholder={placeholder}
        value={textValue}
        onChange={handleTextChange}
        onBlur={handleBlur}
        className={`${className} pr-9 font-mono tabular-nums`}
      />
      <button
        type="button"
        onClick={openPicker}
        aria-label="Ouvrir le calendrier"
        title="Choisir une date dans le calendrier"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
      >
        <Calendar className="h-4 w-4" />
      </button>
      <input
        ref={nativePickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''}
        onChange={(e) => {
          if (e.target.value) {
            onChange(e.target.value);
          }
        }}
        className="pointer-events-none absolute right-2 top-1/2 h-0 w-0 opacity-0"
      />
    </div>
  );
};
