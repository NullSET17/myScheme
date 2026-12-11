"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, Minus, Plus } from "lucide-react";
import { TopBar, Language } from "@/components/TopBar";
import { GenderOption, IncomeBracketOption, matchSchemesLocal } from "@/lib/mock-data";

const AGE_BRACKETS = [
  { label: "< 18", value: 16 },
  { label: "18–25", value: 22 },
  { label: "26–40", value: 32 },
  { label: "41–60", value: 48 },
  { label: "60+", value: 65 },
];

const EDUCATION_LEVELS = ["School", "ITI / Diploma", "College / UG", "Postgrad"];

const INCOME_BRACKETS: { id: IncomeBracketOption; label: string; sub: string }[] = [
  { id: "<1L", label: "< ₹1 Lakh", sub: "BPL / Antyodaya / Low income" },
  { id: "1L-2.5L", label: "₹1L – ₹2.5L", sub: "Eligible for most scholarships & aid" },
  { id: "2.5L-5L", label: "₹2.5L – ₹5L", sub: "Middle-income welfare & housing" },
  { id: "5L+", label: "₹5L+", sub: "Universal & entrepreneurship schemes" },
];

const COPY: Record<
  Language,
  {
    back: string;
    step1: string;
    step2: string;
    step3: string;
    ageTitle: string;
    ageSub: string;
    years: string;
    lifeTitle: string;
    lifeSub: string;
    studentQ: string;
    marriedQ: string;
    eduLabel: string;
    yes: string;
    no: string;
    incomeTitle: string;
    incomeSub: string;
    next: string;
    find: string;
  }
> = {
  en: {
    back: "Back",
    step1: "1. Age",
    step2: "2. Life Stage",
    step3: "3. Income",
    ageTitle: "How old are you?",
    ageSub: "Use the slider or tap a quick age bracket.",
    years: "years old",
    lifeTitle: "A few quick details",
    lifeSub: "Only asked when relevant to your age & gender.",
    studentQ: "Are you currently a student?",
    marriedQ: "Are you married?",
    eduLabel: "Current Education Level",
    yes: "Yes",
    no: "No",
    incomeTitle: "Annual Household Income",
    incomeSub: "Select your approximate family income bracket.",
    next: "Next",
    find: "Find My Schemes",
  },
  kn: {
    back: "ಹಿಂದೆ",
    step1: "1. ವಯಸ್ಸು",
    step2: "2. ಜೀವನ ಹಂತ",
    step3: "3. ಆದಾಯ",
    ageTitle: "ನಿಮ್ಮ ವಯಸ್ಸು ಎಷ್ಟು?",
    ageSub: "ಸ್ಲೈಡರ್ ಬಳಸಿ ಅಥವಾ ವಯಸ್ಸಿನ ಗುಂಪನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    years: "ವರ್ಷ",
    lifeTitle: "ಕೆಲವು ತ್ವರಿತ ವಿವರಗಳು",
    lifeSub: "ನಿಮ್ಮ ವಯಸ್ಸು ಮತ್ತು ಲಿಂಗಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ಪ್ರಶ್ನೆಗಳು ಮಾತ್ರ.",
    studentQ: "ನೀವು ಪ್ರಸ್ತುತ ವಿದ್ಯಾರ್ಥಿಯಾಗಿದ್ದೀರಾ?",
    marriedQ: "ನೀವು ವಿವಾಹಿತರಾಗಿದ್ದೀರಾ?",
    eduLabel: "ಪ್ರಸ್ತುತ ಶಿಕ್ಷಣ ಮಟ್ಟ",
    yes: "ಹೌದು",
    no: "ಇಲ್ಲ",
    incomeTitle: "ವಾರ್ಷಿಕ ಕುಟುಂಬ ಆದಾಯ",
    incomeSub: "ನಿಮ್ಮ ಅಂದಾಜು ಕುಟುಂಬದ ಆದಾಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    next: "ಮುಂದೆ",
    find: "ನನ್ನ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ",
  },
  hi: {
    back: "पीछे",
    step1: "1. आयु",
    step2: "2. जीवन चरण",
    step3: "3. आय",
    ageTitle: "आपकी आयु क्या है?",
    ageSub: "स्लाइडर का उपयोग करें या आयु वर्ग चुनें।",
    years: "वर्ष",
    lifeTitle: "कुछ त्वरित विवरण",
    lifeSub: "केवल आपकी आयु और लिंग से संबंधित प्रश्न।",
    studentQ: "क्या आप वर्तमान में छात्र हैं?",
    marriedQ: "क्या आप विवाहित हैं?",
    eduLabel: "वर्तमान शिक्षा स्तर",
    yes: "हाँ",
    no: "नहीं",
    incomeTitle: "वार्षिक पारिवारिक आय",
    incomeSub: "अपनी अनुमानित पारिवारिक आय चुनें।",
    next: "आगे",
    find: "मेरी योजनाएं खोजें",
  },
};

function CheckProfilerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialLang = (searchParams.get("lang") as Language) || "en";
  const region = searchParams.get("region") || "Karnataka";
  const gender = (searchParams.get("gender") as GenderOption) || "female";

  const [language, setLanguage] = useState<Language>(initialLang);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [age, setAge] = useState<number>(22);
  const [isStudent, setIsStudent] = useState<boolean>(false);
  const [isMarried, setIsMarried] = useState<boolean>(false);
  const [educationLevel, setEducationLevel] = useState<string>("College / UG");
  const [annualIncome, setAnnualIncome] = useState<IncomeBracketOption>("1L-2.5L");
  const [submitting, setSubmitting] = useState(false);

  const t = COPY[language];

  const handleBack = () => {
    if (step > 1) setStep((s) => (s - 1) as 1 | 2 | 3);
    else router.push("/");
  };

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    try {
      const profile = {
        region,
        gender,
        age,
        conditionalAttributes: {
          isStudent: age < 20 ? true : isStudent,
          isMarried: gender === "female" && age >= 20 ? isMarried : false,
          educationLevel: isStudent || age < 20 ? educationLevel : undefined,
        },
        annualIncome,
        language,
      };

      const matched = matchSchemesLocal(profile);
      const totalEstimatedBenefit = matched.reduce((sum, s) => sum + s.benefitAmount, 0);
      sessionStorage.setItem(
        "schemepulse_results",
        JSON.stringify({ profile, count: matched.length, totalEstimatedBenefit, schemes: matched })
      );
      router.push(`/results?lang=${language}`);
    } finally {
      setSubmitting(false);
    }
  }, [age, annualIncome, educationLevel, gender, isMarried, isStudent, language, region, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (step < 3) setStep((s) => (s + 1) as 1 | 2 | 3);
        else if (!submitting) handleSubmit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        router.push("/");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleSubmit, router, step, submitting]);

  const showMaritalToggle = gender === "female" && age >= 20;
  const showEducationPills = isStudent || age < 20;

  return (
    <div className="min-h-dvh flex flex-col">
      <TopBar language={language} onLanguageChange={setLanguage} />

      <main className="flex-1 w-full max-w-md mx-auto px-4 py-3 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-sm font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.back}
          </button>
          <span className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
            {region} • {gender.charAt(0).toUpperCase() + gender.slice(1)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { num: 1, label: t.step1 },
            { num: 2, label: t.step2 },
            { num: 3, label: t.step3 },
          ].map((item) => {
            const active = step === item.num;
            const completed = step > item.num;
            return (
              <div key={item.num} className="flex flex-col gap-1">
                <div
                  className={`h-2 rounded-full transition-colors ${
                    completed ? "bg-blue-600" : active ? "bg-amber-500" : "bg-slate-200"
                  }`}
                />
                <span className={`text-[11px] font-bold ${active ? "text-slate-900" : "text-slate-500"}`}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>

        <section className="bg-white border border-blue-100 rounded-3xl p-5 shadow-sm flex-1 flex flex-col justify-between overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.18 }}
            >
              {step === 1 && (
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 mb-1">{t.ageTitle}</h1>
              <p className="text-sm text-slate-600 mb-6">{t.ageSub}</p>

              <div className="flex items-center justify-center gap-5 mb-6">
                <button
                  type="button"
                  onClick={() => setAge((a) => Math.max(5, a - 1))}
                  className="w-12 h-12 rounded-2xl bg-[#fffaf2] border-2 border-[#f3d9b1] flex items-center justify-center text-slate-800 hover:border-amber-500 cursor-pointer"
                  aria-label="Decrease age"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <div className="text-center min-w-[110px]">
                  <span className="text-4xl font-extrabold text-blue-700">{age}</span>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">{t.years}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setAge((a) => Math.min(90, a + 1))}
                  className="w-12 h-12 rounded-2xl bg-[#fffaf2] border-2 border-[#f3d9b1] flex items-center justify-center text-slate-800 hover:border-amber-500 cursor-pointer"
                  aria-label="Increase age"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>

              <input
                type="range"
                min={5}
                max={90}
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full accent-blue-600 mb-6 cursor-pointer"
              />

              <div className="grid grid-cols-5 gap-2">
                {AGE_BRACKETS.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setAge(b.value)}
                    className={`min-h-[44px] py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      Math.abs(age - b.value) <= 3
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300"
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 mb-1">{t.lifeTitle}</h1>
                <p className="text-sm text-slate-600">{t.lifeSub}</p>
              </div>

              {age >= 20 && (
                <div>
                  <p className="text-sm font-bold text-slate-800 mb-2">{t.studentQ}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[{ val: true, label: t.yes }, { val: false, label: t.no }].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setIsStudent(opt.val)}
                        className={`min-h-[48px] py-3 rounded-2xl font-bold text-sm border-2 transition-all cursor-pointer ${
                          isStudent === opt.val
                            ? "bg-[#fff4e0] border-amber-500 text-slate-900"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showMaritalToggle && (
                <div>
                  <p className="text-sm font-bold text-slate-800 mb-2">{t.marriedQ}</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[{ val: true, label: t.yes }, { val: false, label: t.no }].map((opt) => (
                      <button
                        key={String(opt.val)}
                        type="button"
                        onClick={() => setIsMarried(opt.val)}
                        className={`min-h-[48px] py-3 rounded-2xl font-bold text-sm border-2 transition-all cursor-pointer ${
                          isMarried === opt.val
                            ? "bg-[#fff4e0] border-amber-500 text-slate-900"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {showEducationPills && (
                <div>
                  <p className="text-sm font-bold text-slate-800 mb-2">{t.eduLabel}</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {EDUCATION_LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setEducationLevel(lvl)}
                        className={`min-h-[44px] py-2.5 px-3 rounded-xl text-xs font-bold border-2 transition-all cursor-pointer ${
                          educationLevel === lvl
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "bg-slate-50 border-slate-200 text-slate-700"
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 mb-1">{t.incomeTitle}</h1>
              <p className="text-sm text-slate-600 mb-4">{t.incomeSub}</p>

              <div className="flex flex-col gap-3">
                {INCOME_BRACKETS.map((inc) => {
                  const active = annualIncome === inc.id;
                  return (
                    <button
                      key={inc.id}
                      type="button"
                      onClick={() => setAnnualIncome(inc.id)}
                      className={`w-full min-h-[60px] text-left px-4 py-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                        active
                          ? "bg-[#fff4e0] border-amber-500 shadow-xs"
                          : "bg-[#fffaf2] border-[#f3d9b1] hover:border-amber-400"
                      }`}
                    >
                      <div className="font-extrabold text-base text-slate-900">{inc.label}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{inc.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-6">
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
                className="w-full min-h-[52px] py-3.5 rounded-2xl bg-[#f97316] hover:bg-[#ea580c] text-white font-bold text-base shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{t.next}</span>
                <ArrowRight className="w-5 h-5" />
                <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-white/20 rounded">
                  ⌘↵
                </kbd>
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="w-full min-h-[52px] py-3.5 rounded-2xl bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-70 text-white font-bold text-base shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>{t.find}</span>
                    <ArrowRight className="w-5 h-5" />
                    <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-white/20 rounded">
                      ⌘↵
                    </kbd>
                  </>
                )}
              </button>
            )}
          </div>
            </motion.div>
          </AnimatePresence>
        </section>
      </main>
    </div>
  );
}

export default function CheckPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <CheckProfilerContent />
    </Suspense>
  );
}
