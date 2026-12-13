import React, { useEffect, useState } from 'react';
import { Delete, RotateCcw } from 'lucide-react';

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export default function PinKeypad({
  pinLength = 4,
  onComplete,
  error = false,
  disabled = false,
  dark = true,
  label = '',
}) {
  const [digits, setDigits] = useState('');

  useEffect(() => {
    setDigits('');
  }, [pinLength, error]);

  const pushDigit = (d) => {
    if (disabled || digits.length >= pinLength) return;
    const next = digits + d;
    setDigits(next);
    if (next.length === pinLength && onComplete) {
      setTimeout(() => {
        onComplete(next);
        setDigits('');
      }, 120);
    }
  };

  const popDigit = () => {
    if (disabled || digits.length === 0) return;
    setDigits((prev) => prev.slice(0, -1));
  };

  const clearDigits = () => {
    if (disabled) return;
    setDigits('');
  };

  // Support physical keyboard entry too
  useEffect(() => {
    const onKeyDown = (e) => {
      if (disabled) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pushDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        popDigit();
      } else if (e.key === 'Escape') {
        clearDigits();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const btnBase = dark
    ? 'border border-[#C8A24A]/35 bg-white/10 text-white hover:bg-[#E5C158] hover:text-[#082C56] active:scale-95'
    : 'border border-slate-300 bg-white text-[#0F172A] hover:border-[#C8A24A] hover:bg-[#FAF6EE] active:scale-95';

  return (
    <div dir="ltr" className="flex flex-col items-center select-none">
      {label && (
        <div className={`mb-2 text-xs font-extrabold ${dark ? 'text-sky-100' : 'text-slate-700'}`}>
          {label}
        </div>
      )}

      {/* Masked PIN dots indicator */}
      <div className="mb-4 flex items-center justify-center gap-3">
        {Array.from({ length: pinLength }).map((_, idx) => {
          const filled = idx < digits.length;
          return (
            <span
              key={idx}
              className={`h-4 w-4 rounded-full border-2 transition-all ${
                error
                  ? 'border-red-500 bg-red-500 scale-110'
                  : filled
                  ? 'border-[#E5C158] bg-[#E5C158] scale-110 shadow-[0_0_8px_rgba(229,193,88,0.6)]'
                  : dark
                  ? 'border-white/40 bg-transparent'
                  : 'border-slate-300 bg-transparent'
              }`}
            />
          );
        })}
      </div>

      {/* Numeric Keypad Grid */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        {KEYPAD_DIGITS.map((num) => (
          <button
            key={num}
            type="button"
            disabled={disabled}
            onClick={() => pushDigit(num)}
            className={`flex h-14 w-16 items-center justify-center rounded-2xl font-mono text-xl font-extrabold shadow-xs transition sm:h-14 sm:w-20 ${btnBase}`}
          >
            {num}
          </button>
        ))}

        <button
          type="button"
          disabled={disabled}
          onClick={clearDigits}
          title="Clear"
          className={`flex h-14 w-16 items-center justify-center rounded-2xl text-xs font-bold transition sm:h-14 sm:w-20 ${
            dark
              ? 'border border-white/15 bg-white/5 text-sky-200 hover:bg-white/15'
              : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <RotateCcw size={18} />
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => pushDigit('0')}
          className={`flex h-14 w-16 items-center justify-center rounded-2xl font-mono text-xl font-extrabold shadow-xs transition sm:h-14 sm:w-20 ${btnBase}`}
        >
          0
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={popDigit}
          title="Backspace"
          className={`flex h-14 w-16 items-center justify-center rounded-2xl text-xs font-bold transition sm:h-14 sm:w-20 ${
            dark
              ? 'border border-white/15 bg-white/5 text-sky-200 hover:bg-white/15'
              : 'border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Delete size={19} />
        </button>
      </div>
    </div>
  );
}
