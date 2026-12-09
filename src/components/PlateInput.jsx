import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { formatPlateInput, validatePlate, PLATE_FORMAT_LABEL } from '../utils/plateValidator';

/**
 * Controlled Indonesian plate input. Keeps typing normalized and supports
 * any two-letter region code with 1-4 digits.
 * Pass `showValidation` to render inline format feedback.
 */
export default function PlateInput({
  value,
  onChange,
  error,
  showValidation = true,
  label = 'License plate',
  required = false,
  helper = `Indonesian format ${PLATE_FORMAT_LABEL} · 2-letter region · 1–4 digits · 2-letter suffix`,
  disabled = false,
  id = 'plate-input',
  autoFocus = false,
  raw = false,
}) {
  const validation = validatePlate(value);
  const hasValue = Boolean(value && value.length >= 3);
  const displayError = error || (showValidation && hasValue && !validation.valid ? validation.error : null);

  return (
    <div>
      {label && (
        <label htmlFor={id} className="label">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 flex h-5 items-center gap-1 rounded bg-navy-950 px-1.5 font-mono text-[8.5px] font-bold text-white">
          <span className="text-park-300">●</span> ID
        </span>
        <input
          id={id}
          type="text"
          autoFocus={autoFocus}
          value={value}
          onChange={(event) =>
            onChange(
              raw
                ? event.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 12)
                : formatPlateInput(event.target.value),
            )
          }
          placeholder="BK 1234 AB"
          disabled={disabled}
          maxLength={raw ? 12 : 10}
          autoComplete="off"
          spellCheck={false}
          className={`input h-11 pl-[62px] pr-9 font-mono text-[14px] font-bold uppercase tracking-[0.12em] ${
            displayError ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-500/10' : hasValue && validation.valid ? 'border-park-300' : ''
          }`}
          aria-invalid={Boolean(displayError)}
          aria-describedby={`${id}-hint`}
        />
        {hasValue && showValidation && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
            {validation.valid ? (
              <CheckCircle2 size={16} className="text-park-600" />
            ) : (
              <AlertCircle size={16} className="text-rose-500" />
            )}
          </span>
        )}
      </div>
      <p id={`${id}-hint`} className={`mt-1.5 text-[10px] leading-relaxed ${displayError ? 'font-medium text-rose-600' : 'text-slate-400'}`}>
        {displayError || helper}
      </p>
    </div>
  );
}
