import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export const COUNTRIES = [
  { code: 'AF', name: 'Afghanistan', dial: '+93', flag: '🇦🇫', maxLen: 9 },
  { code: 'PK', name: 'Pakistan', dial: '+92', flag: '🇵🇰', maxLen: 10 },
  { code: 'IR', name: 'Iran', dial: '+98', flag: '🇮🇷', maxLen: 10 },
  { code: 'TJ', name: 'Tajikistan', dial: '+992', flag: '🇹🇯', maxLen: 9 },
  { code: 'UZ', name: 'Uzbekistan', dial: '+998', flag: '🇺🇿', maxLen: 9 },
  { code: 'TM', name: 'Turkmenistan', dial: '+993', flag: '🇹🇲', maxLen: 8 },
  { code: 'KZ', name: 'Kazakhstan', dial: '+7', flag: '🇰🇿', maxLen: 10 },
  { code: 'KG', name: 'Kyrgyzstan', dial: '+996', flag: '🇰🇬', maxLen: 9 },
  { code: 'AE', name: 'United Arab Emirates', dial: '+971', flag: '🇦🇪', maxLen: 9 },
  { code: 'SA', name: 'Saudi Arabia', dial: '+966', flag: '🇸🇦', maxLen: 9 },
  { code: 'QA', name: 'Qatar', dial: '+974', flag: '🇶🇦', maxLen: 8 },
  { code: 'KW', name: 'Kuwait', dial: '+965', flag: '🇰🇼', maxLen: 8 },
  { code: 'OM', name: 'Oman', dial: '+968', flag: '🇴🇲', maxLen: 8 },
  { code: 'BH', name: 'Bahrain', dial: '+973', flag: '🇧🇭', maxLen: 8 },
  { code: 'IQ', name: 'Iraq', dial: '+964', flag: '🇮🇶', maxLen: 10 },
  { code: 'JO', name: 'Jordan', dial: '+962', flag: '🇯🇴', maxLen: 9 },
  { code: 'LB', name: 'Lebanon', dial: '+961', flag: '🇱🇧', maxLen: 8 },
  { code: 'SY', name: 'Syria', dial: '+963', flag: '🇸🇾', maxLen: 9 },
  { code: 'YE', name: 'Yemen', dial: '+967', flag: '🇾🇪', maxLen: 9 },
  { code: 'EG', name: 'Egypt', dial: '+20', flag: '🇪🇬', maxLen: 10 },
  { code: 'TR', name: 'Türkiye', dial: '+90', flag: '🇹🇷', maxLen: 10 },
  { code: 'AZ', name: 'Azerbaijan', dial: '+994', flag: '🇦🇿', maxLen: 9 },
  { code: 'IN', name: 'India', dial: '+91', flag: '🇮🇳', maxLen: 10 },
  { code: 'BD', name: 'Bangladesh', dial: '+880', flag: '🇧🇩', maxLen: 10 },
  { code: 'CN', name: 'China', dial: '+86', flag: '🇨🇳', maxLen: 11 },
  { code: 'JP', name: 'Japan', dial: '+81', flag: '🇯🇵', maxLen: 10 },
  { code: 'KR', name: 'South Korea', dial: '+82', flag: '🇰🇷', maxLen: 10 },
  { code: 'MY', name: 'Malaysia', dial: '+60', flag: '🇲🇾', maxLen: 10 },
  { code: 'ID', name: 'Indonesia', dial: '+62', flag: '🇮🇩', maxLen: 11 },
  { code: 'SG', name: 'Singapore', dial: '+65', flag: '🇸🇬', maxLen: 8 },
  { code: 'TH', name: 'Thailand', dial: '+66', flag: '🇹🇭', maxLen: 9 },
  { code: 'RU', name: 'Russia', dial: '+7', flag: '🇷🇺', maxLen: 10 },
  { code: 'DE', name: 'Germany', dial: '+49', flag: '🇩🇪', maxLen: 11 },
  { code: 'GB', name: 'United Kingdom', dial: '+44', flag: '🇬🇧', maxLen: 10 },
  { code: 'FR', name: 'France', dial: '+33', flag: '🇫🇷', maxLen: 9 },
  { code: 'IT', name: 'Italy', dial: '+39', flag: '🇮🇹', maxLen: 10 },
  { code: 'ES', name: 'Spain', dial: '+34', flag: '🇪🇸', maxLen: 9 },
  { code: 'NL', name: 'Netherlands', dial: '+31', flag: '🇳🇱', maxLen: 9 },
  { code: 'BE', name: 'Belgium', dial: '+32', flag: '🇧🇪', maxLen: 9 },
  { code: 'CH', name: 'Switzerland', dial: '+41', flag: '🇨🇭', maxLen: 9 },
  { code: 'AT', name: 'Austria', dial: '+43', flag: '🇦🇹', maxLen: 10 },
  { code: 'SE', name: 'Sweden', dial: '+46', flag: '🇸🇪', maxLen: 9 },
  { code: 'NO', name: 'Norway', dial: '+47', flag: '🇳🇴', maxLen: 8 },
  { code: 'DK', name: 'Denmark', dial: '+45', flag: '🇩🇰', maxLen: 8 },
  { code: 'FI', name: 'Finland', dial: '+358', flag: '🇫🇮', maxLen: 10 },
  { code: 'PL', name: 'Poland', dial: '+48', flag: '🇵🇱', maxLen: 9 },
  { code: 'GR', name: 'Greece', dial: '+30', flag: '🇬🇷', maxLen: 10 },
  { code: 'PT', name: 'Portugal', dial: '+351', flag: '🇵🇹', maxLen: 9 },
  { code: 'IE', name: 'Ireland', dial: '+353', flag: '🇮🇪', maxLen: 9 },
  { code: 'UA', name: 'Ukraine', dial: '+380', flag: '🇺🇦', maxLen: 9 },
  { code: 'US', name: 'United States', dial: '+1', flag: '🇺🇸', maxLen: 10 },
  { code: 'CA', name: 'Canada', dial: '+1', flag: '🇨🇦', maxLen: 10 },
  { code: 'BR', name: 'Brazil', dial: '+55', flag: '🇧🇷', maxLen: 11 },
  { code: 'MX', name: 'Mexico', dial: '+52', flag: '🇲🇽', maxLen: 10 },
  { code: 'AU', name: 'Australia', dial: '+61', flag: '🇦🇺', maxLen: 9 },
  { code: 'NZ', name: 'New Zealand', dial: '+64', flag: '🇳🇿', maxLen: 9 },
  { code: 'ZA', name: 'South Africa', dial: '+27', flag: '🇿🇦', maxLen: 9 },
  { code: 'NG', name: 'Nigeria', dial: '+234', flag: '🇳🇬', maxLen: 10 },
  { code: 'KE', name: 'Kenya', dial: '+254', flag: '🇰🇪', maxLen: 9 },
  { code: 'MA', name: 'Morocco', dial: '+212', flag: '🇲🇦', maxLen: 9 },
  { code: 'DZ', name: 'Algeria', dial: '+213', flag: '🇩🇿', maxLen: 9 },
  { code: 'TN', name: 'Tunisia', dial: '+216', flag: '🇹🇳', maxLen: 8 },
];
export default function InternationalPhoneInput({ value = '', onChange }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(COUNTRIES[0]);
  const [localDigits, setLocalDigits] = useState('');
  const boxRef = useRef(null);

  useEffect(() => {
    const raw = String(value || '');
    const matched = COUNTRIES.find((c) => raw.includes(`(${c.dial})`));
    if (matched) {
      setSelected(matched);
      const after = raw.split(`(${matched.dial})`)[1] || '';
      setLocalDigits(after.replace(/\D/g, '').slice(0, matched.maxLen));
    } else if (!raw) {
      setLocalDigits('');
    }
  }, [value]);

  useEffect(() => {
    const handler = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const updateFullValue = (country, rawDigits) => {
    let digits = String(rawDigits || '').replace(/\D/g, '');
    if (digits.startsWith('0')) digits = digits.slice(1);
    digits = digits.slice(0, country.maxLen);
    setLocalDigits(digits);
    onChange(digits ? `(${country.dial}) ${digits}` : '');
  };

  const filtered = COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.dial.includes(search) ||
      c.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={boxRef} dir="ltr" className="relative w-full text-left">
      <div className="flex w-full items-center overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-[#0B3A70]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex shrink-0 items-center gap-1.5 border-r border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
        >
          <span className="text-base leading-none">{selected.flag}</span>
          <span className="font-mono text-[#0B3A70]">({selected.dial})</span>
          <ChevronDown size={13} className="text-slate-500" />
        </button>

        <input
          type="tel"
          dir="ltr"
          value={localDigits}
          onChange={(e) => updateFullValue(selected, e.target.value)}
          placeholder="744421319"
          className="w-full px-3 py-2 font-mono text-xs font-semibold text-slate-900 outline-none"
        />
      </div>

      {open && (
        <div className="absolute left-0 right-0 z-50 mt-1 max-h-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center gap-1.5 border-b border-slate-100 px-2.5 py-2">
            <Search size={14} className="text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search country or +93..."
              className="w-full text-xs outline-none"
            />
          </div>
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-50">
            {filtered.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  setSelected(c);
                  setOpen(false);
                  setSearch('');
                  updateFullValue(c, localDigits);
                }}
                className="flex w-full items-center justify-between px-3 py-2 text-xs hover:bg-slate-50"
              >
                <span className="flex items-center gap-2 font-semibold text-slate-800">
                  <span className="text-base">{c.flag}</span>
                  <span>{c.name}</span>
                </span>
                <span className="font-mono font-bold text-[#0B3A70]">({c.dial})</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
