"use client";

import Link from "next/link";
import { Languages } from "lucide-react";

export type Language = "en" | "kn" | "hi";

interface TopBarProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

const LANG_OPTIONS: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "hi", label: "हिंदी" },
];

export function TopBar({ language, onLanguageChange }: TopBarProps) {
  return (
    <header className="w-full max-w-md mx-auto px-4 pt-4 pb-2 flex items-center justify-between">
      <Link href="/" className="flex items-center gap-2.5 min-h-[44px]">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-blue-400 flex items-center justify-center shadow-sm">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="w-5 h-5 text-white"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <path d="M12 3L3 8l9 5 9-5-9-5z" fill="currentColor" fillOpacity="0.25" />
            <path d="M3 13l9 5 9-5" />
            <path d="M3 17.5l9 5 9-5" />
          </svg>
        </div>
        <span className="text-lg font-extrabold tracking-tight text-slate-900">
          SchemePulse
        </span>
      </Link>

      <div
        className="flex items-center bg-white/95 border border-slate-200 rounded-full p-1 shadow-xs"
        role="group"
        aria-label="Language switcher"
      >
        <Languages className="w-3.5 h-3.5 text-slate-500 ml-2 mr-1" />
        {LANG_OPTIONS.map((opt) => {
          const active = language === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => onLanguageChange(opt.code)}
              className={`px-2.5 py-1.5 min-h-[32px] text-xs font-bold rounded-full transition-colors cursor-pointer ${
                active
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
