"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";

const COUNTRY_CODES = [
  { code: "+1", label: "🇺🇸 +1 (US/CA)" },
  { code: "+53", label: "🇨🇺 +53 (CU)" },
  { code: "+34", label: "🇪🇸 +34 (ES)" },
  { code: "+52", label: "🇲🇽 +52 (MX)" },
  { code: "+57", label: "🇨🇴 +57 (CO)" },
  { code: "+54", label: "🇦🇷 +54 (AR)" },
  { code: "+56", label: "🇨🇱 +56 (CL)" },
  { code: "+51", label: "🇵🇪 +51 (PE)" },
  { code: "+58", label: "🇻🇪 +58 (VE)" },
];

function splitPhone(full: string): { prefix: string; local: string } {
  const trimmed = full.trim();
  const match = COUNTRY_CODES.find((c) => trimmed.startsWith(c.code));
  if (match) {
    return {
      prefix: match.code,
      local: trimmed.slice(match.code.length).trim(),
    };
  }
  if (trimmed.startsWith("+")) {
    return { prefix: "custom", local: trimmed };
  }
  return { prefix: "+1", local: trimmed };
}

interface Props {
  value: string;
  onChange: (fullPhone: string) => void;
  id?: string;
  placeholder?: string;
}

export function PhoneInput({
  value,
  onChange,
  id = "phone",
  placeholder = "305 555 0199",
}: Props) {
  const initial = splitPhone(value);
  const [prefix, setPrefix] = useState(initial.prefix);
  const [localNumber, setLocalNumber] = useState(initial.local);

  const emit = (nextPrefix: string, nextLocal: string) => {
    const clean = nextLocal.trim();
    if (!clean) {
      onChange("");
      return;
    }
    if (nextPrefix === "custom" || clean.startsWith("+")) {
      onChange(clean);
    } else {
      onChange(`${nextPrefix} ${clean}`);
    }
  };

  return (
    <div className="flex gap-2">
      <select
        aria-label="Código de país"
        value={prefix}
        onChange={(e) => {
          const next = e.target.value;
          setPrefix(next);
          emit(next, localNumber);
        }}
        className="h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-orange-500 focus:outline-none"
      >
        {COUNTRY_CODES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
        <option value="custom">🌐 Otro (+)</option>
      </select>

      <Input
        id={id}
        type="tel"
        value={localNumber}
        onChange={(e) => {
          const val = e.target.value;
          setLocalNumber(val);
          emit(prefix, val);
        }}
        placeholder={prefix === "custom" ? "+44 7700 900077" : placeholder}
        className="h-10 flex-1 rounded-xl bg-white"
      />
    </div>
  );
}
