"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  FileText,
} from "lucide-react";
import { Language } from "@/components/TopBar";
import { matchSchemesLocal } from "@/lib/mock-data";

interface SchemePreviewPanelProps {
  language: Language;
  region: string;
}

const LABELS: Record<
  Language,
  {
    title: string;
    tabAll: string;
    tabClosing: string;
    tabSaved: string;
    closingIn: string;
    ongoing: string;
    docs: string;
    apply: string;
    getAlert: string;
    alertActive: string;
    toastMsg: string;
    empty: string;
  }
> = {
  en: {
    title: "Live Eligible Schemes Preview",
    tabAll: "All Eligible",
    tabClosing: "Closing Soon (<15d)",
    tabSaved: "Saved Alerts",
    closingIn: "Closing in {days} days",
    ongoing: "Ongoing",
    docs: "Required Documents",
    apply: "Apply Official",
    getAlert: "Get WhatsApp Alert",
    alertActive: "WhatsApp Alert Active ✓",
    toastMsg: "WhatsApp deadline alert preview activated!",
    empty: "No schemes in this filter yet.",
  },
  kn: {
    title: "ಲೈವ್ ಅರ್ಹ ಯೋಜನೆಗಳ ಮುನ್ನೋಟ",
    tabAll: "ಎಲ್ಲಾ ಅರ್ಹ",
    tabClosing: "ಶೀಘ್ರದಲ್ಲೇ ಮುಕ್ತಾಯ (<15d)",
    tabSaved: "ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳು",
    closingIn: "{days} ದಿನಗಳಲ್ಲಿ ಮುಕ್ತಾಯ",
    ongoing: "ನಿರಂತರ",
    docs: "ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು",
    apply: "ಅಧಿಕೃತ ಅರ್ಜಿ",
    getAlert: "WhatsApp ಎಚ್ಚರಿಕೆ",
    alertActive: "WhatsApp ಸಕ್ರಿಯ ✓",
    toastMsg: "WhatsApp ಅಂತಿಮ ದಿನಾಂಕ ಎಚ್ಚರಿಕೆ ಸಕ್ರಿಯವಾಗಿದೆ!",
    empty: "ಈ ವಿಭಾಗದಲ್ಲಿ ಯಾವುದೇ ಯೋಜನೆಗಳಿಲ್ಲ.",
  },
  hi: {
    title: "लाइव पात्र योजनाओं का पूर्वावलोकन",
    tabAll: "सभी पात्र",
    tabClosing: "जल्द समाप्त (<15d)",
    tabSaved: "सहेजे गए अलर्ट",
    closingIn: "{days} दिनों में समाप्त",
    ongoing: "निरंतर",
    docs: "आवश्यक दस्तावेज़",
    apply: "आधिकारिक आवेदन",
    getAlert: "WhatsApp अलर्ट",
    alertActive: "WhatsApp सक्रिय ✓",
    toastMsg: "WhatsApp अंतिम तिथि अलर्ट सक्रिय हो गया!",
    empty: "इस श्रेणी में कोई योजना नहीं मिली।",
  },
};

export function SchemePreviewPanel({ language, region }: SchemePreviewPanelProps) {
  const [activeTab, setActiveTab] = useState<"all" | "closing" | "saved">("all");
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [savedAlerts, setSavedAlerts] = useState<Record<string, boolean>>({});
  const t = LABELS[language];

  const schemes = matchSchemesLocal({
    region,
    gender: "female",
    age: 22,
    conditionalAttributes: { isStudent: true, isMarried: false },
    annualIncome: "1L-2.5L",
  });

  const filtered = schemes.filter((s) => {
    if (activeTab === "closing") return s.daysRemaining !== null && s.daysRemaining < 15;
    if (activeTab === "saved") return Boolean(savedAlerts[s.id]);
    return true;
  });

  const handleToggleAlert = (id: string) => {
    setSavedAlerts((prev) => ({ ...prev, [id]: !prev[id] }));
    if (!savedAlerts[id]) toast.success(t.toastMsg);
  };

  return (
    <section className="bg-white/95 border border-blue-100 rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold text-slate-900">{t.title}</h2>
        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
          {region}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5 bg-slate-100/80 p-1 rounded-2xl">
        {[
          { id: "all" as const, label: t.tabAll },
          { id: "closing" as const, label: t.tabClosing },
          { id: "saved" as const, label: `${t.tabSaved} (${Object.values(savedAlerts).filter(Boolean).length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-11 py-2 px-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? "bg-blue-600 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl p-6 text-center text-sm text-slate-500 border border-slate-200">
            {t.empty}
          </div>
        ) : (
          filtered.map((scheme) => {
            const isDocsOpen = Boolean(expandedDocs[scheme.id]);
            const isAlertActive = Boolean(savedAlerts[scheme.id]);
            const days = scheme.daysRemaining;

            let badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
            let badgeText = t.ongoing;
            if (days !== null) {
              badgeText = t.closingIn.replace("{days}", String(days));
              if (days < 7) badgeClass = "bg-red-50 text-red-700 border-red-200";
              else if (days < 30) badgeClass = "bg-amber-50 text-amber-800 border-amber-200";
            }

            return (
              <article
                key={scheme.id}
                className="bg-[#fffaf2] border-2 border-[#f3d9b1] rounded-2xl p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                    {scheme.name[language]}
                  </h3>
                  <span className="shrink-0 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-800">
                    {scheme.authority}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900">
                    {scheme.benefitDisplay[language]}
                  </span>
                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeClass}`}>
                    <Clock className="w-3 h-3" />
                    {badgeText}
                  </span>
                </div>

                <div className="border-t border-[#f3d9b1]/80 pt-2">
                  <button
                    type="button"
                    onClick={() => setExpandedDocs((p) => ({ ...p, [scheme.id]: !p[scheme.id] }))}
                    className="w-full min-h-11 flex items-center justify-between text-xs font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-amber-700" />
                      {t.docs} ({scheme.documents.length})
                    </span>
                    {isDocsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {isDocsOpen && (
                    <ul className="mt-1.5 space-y-1 pl-1">
                      {scheme.documents.map((doc, idx) => (
                        <li key={idx} className="text-xs text-slate-700 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
                          <span>{doc[language]}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={scheme.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-11 py-2.5 px-3 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>{t.apply}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleToggleAlert(scheme.id)}
                    className={`min-h-11 py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
                      isAlertActive
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "bg-white border-emerald-600 text-emerald-700 hover:bg-emerald-50"
                    }`}
                  >
                    {isAlertActive ? <CheckCircle2 className="w-3.5 h-3.5" /> : <BellRing className="w-3.5 h-3.5" />}
                    <span>{isAlertActive ? t.alertActive : t.getAlert}</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
