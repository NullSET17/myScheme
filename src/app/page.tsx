"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { ShieldCheck, Sparkles, MapPin, ChevronRight } from "lucide-react";
import { TopBar, Language } from "@/components/TopBar";
import { SchemePreviewPanel } from "@/components/SchemePreviewPanel";
import { GenderOption } from "@/lib/mock-data";

const REGIONS = ["Karnataka", "All India", "Maharashtra", "Tamil Nadu", "Uttar Pradesh"];

const COPY: Record<
  Language,
  {
    badge: string;
    headline: string;
    subhead: string;
    stateLabel: string;
    genderPrompt: string;
    female: string;
    male: string;
    other: string;
    activeSchemes: string;
    noLogin: string;
  }
> = {
  en: {
    badge: "30-Second Triage",
    headline: "Find Government Schemes You Qualify For in 30 Seconds",
    subhead: "Deadline-first eligibility check. No forms, no login.",
    stateLabel: "State / Region",
    genderPrompt: "Tap your gender to start immediately",
    female: "Female",
    male: "Male",
    other: "Other",
    activeSchemes: "160+ Active Central & State Schemes",
    noLogin: "No Login Required",
  },
  kn: {
    badge: "30-ಸೆಕೆಂಡ್ ಪರಿಶೀಲನೆ",
    headline: "30 ಸೆಕೆಂಡುಗಳಲ್ಲಿ ನೀವು ಅರ್ಹರಾಗಿರುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ",
    subhead: "ಅಂತಿಮ ದಿನಾಂಕದ ಆದ್ಯತೆಯ ಅರ್ಹತೆ ಪರಿಶೀಲನೆ. ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ.",
    stateLabel: "ರಾಜ್ಯ / ಪ್ರದೇಶ",
    genderPrompt: "ತಕ್ಷಣ ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಲಿಂಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    female: "ಮಹಿಳೆ",
    male: "ಪುರುಷ",
    other: "ಇತರೆ",
    activeSchemes: "160+ ಸಕ್ರಿಯ ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಯೋಜನೆಗಳು",
    noLogin: "ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ",
  },
  hi: {
    badge: "30-सेकंड जांच",
    headline: "30 सेकंड में जानें कि आप किन सरकारी योजनाओं के पात्र हैं",
    subhead: "अंतिम तिथि के अनुसार त्वरित जांच। कोई लॉगिन आवश्यक नहीं।",
    stateLabel: "राज्य / क्षेत्र",
    genderPrompt: "तुरंत शुरू करने के लिए अपना लिंग चुनें",
    female: "महिला",
    male: "पुरुष",
    other: "अन्य",
    activeSchemes: "160+ सक्रिय केंद्र और राज्य योजनाएं",
    noLogin: "लॉगिन की आवश्यकता नहीं",
  },
};

const GENDER_TILES: { id: GenderOption; emoji: string; key: "female" | "male" | "other" }[] = [
  { id: "female", emoji: "👩🏽", key: "female" },
  { id: "male", emoji: "👨🏽", key: "male" },
  { id: "other", emoji: "🧑🏽‍🤝‍🧑🏽", key: "other" },
];

export default function HomePage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("en");
  const [region, setRegion] = useState<string>("Karnataka");
  const t = COPY[language];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setRegion("Karnataka");
        setLanguage("en");
        toast.info("Screener reset to default");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSelectGender = (gender: GenderOption) => {
    const params = new URLSearchParams({ region, gender, lang: language });
    router.push(`/check?${params.toString()}`);
  };

  return (
    <div className="min-h-dvh max-w-7xl mx-auto px-4 pb-8 flex flex-col">
      <TopBar language={language} onLanguageChange={setLanguage} />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3 items-start">
        {/* Left Controls (col-span-5) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="lg:col-span-5 flex flex-col gap-4"
        >
          <section className="bg-white/95 border border-blue-100 rounded-3xl p-5 shadow-sm">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.badge}</span>
            </div>

            <h1 className="text-2xl font-extrabold text-slate-900 leading-tight mb-2">
              {t.headline}
            </h1>
            <p className="text-sm text-slate-600 mb-5">{t.subhead}</p>

            <div className="mb-5">
              <label
                htmlFor="region-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                {t.stateLabel}
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="region-select"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full min-h-11 pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/80 text-slate-900 font-semibold text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                {t.genderPrompt}
              </p>
              <div className="flex flex-col gap-3">
                {GENDER_TILES.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => handleSelectGender(tile.id)}
                    className="w-full min-h-11 flex items-center justify-between px-4 py-3.5 rounded-2xl bg-[#fffaf2] border-2 border-[#f3d9b1] hover:border-amber-500 hover:bg-[#fff4e0] active:scale-[0.99] transition-all cursor-pointer shadow-xs"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="text-3xl leading-none" aria-hidden="true">
                        {tile.emoji}
                      </span>
                      <span className="text-base font-bold text-slate-900">
                        {t[tile.key]}
                      </span>
                    </div>
                    <ChevronRight className="w-5 h-5 text-amber-600" />
                  </button>
                ))}
              </div>
            </div>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 px-1">
            <span className="font-semibold">{t.activeSchemes}</span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" />
              {t.noLogin}
            </span>
          </footer>
        </motion.div>

        {/* Right Output (col-span-7) */}
        <div className="lg:col-span-7">
          <SchemePreviewPanel language={language} region={region} />
        </div>
      </main>
    </div>
  );
}
