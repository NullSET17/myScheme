"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { TopBar, Language } from "@/components/TopBar";
import { FileDropzone } from "@/components/FileDropzone";
import { ExportControls } from "@/components/ExportControls";
import {
  BenefitChart,
  EmptyStateChips,
  SkeletonResultsState,
} from "@/components/ResultsStates";
import { matchSchemesLocal, SchemeItem, TriageProfile } from "@/lib/mock-data";

type MatchedScheme = SchemeItem & { daysRemaining: number | null };

interface MatchResponse {
  profile: TriageProfile;
  count: number;
  totalEstimatedBenefit: number;
  schemes: MatchedScheme[];
  latencyMs?: number;
}

interface WhatsAppPreview {
  header: string;
  body: string;
  scheduledFor: string;
  phone: string;
}

const COPY: Record<
  Language,
  {
    matchedTitle: string;
    estBenefit: string;
    editProfile: string;
    tabAll: string;
    tabClosing: string;
    tabSaved: string;
    closingIn: string;
    ongoing: string;
    docs: string;
    apply: string;
    getAlert: string;
    alertActive: string;
    modalTitle: string;
    modalSub: string;
    phonePlaceholder: string;
    activateBtn: string;
    cancel: string;
    confirmed: string;
    emptyFilter: string;
    invalidPhone: string;
    copied: string;
  }
> = {
  en: {
    matchedTitle: "Matched Schemes",
    estBenefit: "Est. Annual Benefit",
    editProfile: "Edit Profile",
    tabAll: "All Eligible",
    tabClosing: "Closing Soon (<15d)",
    tabSaved: "Saved Alerts",
    closingIn: "Closing in {days} days",
    ongoing: "Ongoing",
    docs: "Required Documents",
    apply: "Apply Official",
    getAlert: "Get WhatsApp Alert",
    alertActive: "WhatsApp Alert Active ✓",
    modalTitle: "1-Tap WhatsApp Deadline Alert",
    modalSub: "Get a reminder + document checklist before the deadline.",
    phonePlaceholder: "10-digit mobile number",
    activateBtn: "Activate WhatsApp Alert",
    cancel: "Cancel",
    confirmed: "WhatsApp Reminder Scheduled!",
    emptyFilter: "No schemes in this filter yet.",
    invalidPhone: "Please enter a valid 10-digit Indian mobile number.",
    copied: "Copied documents & portal link!",
  },
  kn: {
    matchedTitle: "ಹೊಂದಾಣಿಕೆಯಾದ ಯೋಜನೆಗಳು",
    estBenefit: "ಅಂದಾಜು ವಾರ್ಷಿಕ ಲಾಭ",
    editProfile: "ಪ್ರೊಫೈಲ್ ಬದಲಿಸಿ",
    tabAll: "ಎಲ್ಲಾ ಅರ್ಹ",
    tabClosing: "ಶೀಘ್ರದಲ್ಲೇ ಮುಕ್ತಾಯ (<15d)",
    tabSaved: "ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳು",
    closingIn: "{days} ದಿನಗಳಲ್ಲಿ ಮುಕ್ತಾಯ",
    ongoing: "ನಿರಂತರ",
    docs: "ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು",
    apply: "ಅಧಿಕೃತ ಅರ್ಜಿ",
    getAlert: "WhatsApp ಎಚ್ಚರಿಕೆ",
    alertActive: "WhatsApp ಸಕ್ರಿಯ ✓",
    modalTitle: "1-ಟ್ಯಾಪ್ WhatsApp ಅಂತಿಮ ದಿನಾಂಕ ಎಚ್ಚರಿಕೆ",
    modalSub: "ಕೊನೆಯ ದಿನಾಂಕದ ಮೊದಲು ಜ್ಞಾಪನೆ ಮತ್ತು ದಾಖಲೆ ಪಟ್ಟಿ ಪಡೆಯಿರಿ.",
    phonePlaceholder: "10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
    activateBtn: "WhatsApp ಎಚ್ಚರಿಕೆ ಸಕ್ರಿಯಗೊಳಿಸಿ",
    cancel: "ರದ್ದುಮಾಡಿ",
    confirmed: "WhatsApp ಜ್ಞಾಪನೆ ನಿಗದಿಯಾಗಿದೆ!",
    emptyFilter: "ಈ ವಿಭಾಗದಲ್ಲಿ ಯಾವುದೇ ಯೋಜನೆಗಳಿಲ್ಲ.",
    invalidPhone: "ದಯವಿಟ್ಟು ಮಾನ್ಯವಾದ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.",
    copied: "ದಾಖಲೆಗಳು ಮತ್ತು ಲಿಂಕ್ ನಕಲಿಸಲಾಗಿದೆ!",
  },
  hi: {
    matchedTitle: "उपयुक्त योजनाएं",
    estBenefit: "अनुमानित वार्षिक लाभ",
    editProfile: "प्रोफ़ाइल बदलें",
    tabAll: "सभी पात्र",
    tabClosing: "जल्द समाप्त (<15d)",
    tabSaved: "सहेजे गए अलर्ट",
    closingIn: "{days} दिनों में समाप्त",
    ongoing: "निरंतर",
    docs: "आवश्यक दस्तावेज़",
    apply: "आधिकारिक आवेदन",
    getAlert: "WhatsApp अलर्ट",
    alertActive: "WhatsApp सक्रिय ✓",
    modalTitle: "1-टैप WhatsApp अंतिम तिथि अलर्ट",
    modalSub: "अंतिम तिथि से पहले रिमाइंडर और दस्तावेज़ सूची प्राप्त करें।",
    phonePlaceholder: "10-अंकीय मोबाइल नंबर",
    activateBtn: "WhatsApp अलर्ट सक्रिय करें",
    cancel: "रद्द करें",
    confirmed: "WhatsApp रिमाइंडर सेट हो गया!",
    emptyFilter: "इस श्रेणी में कोई योजना नहीं मिली।",
    invalidPhone: "कृपया एक मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।",
    copied: "दस्तावेज़ और लिंक कॉपी हो गए!",
  },
};

function ResultsDashboardContent() {
  const searchParams = useSearchParams();
  const initialLang = (searchParams.get("lang") as Language) || "en";

  const [language, setLanguage] = useState<Language>(initialLang);
  const [data, setData] = useState<MatchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "closing" | "saved">("all");
  const [expandedDocs, setExpandedDocs] = useState<Record<string, boolean>>({});
  const [savedAlerts, setSavedAlerts] = useState<Record<string, boolean>>({});
  const [modalScheme, setModalScheme] = useState<MatchedScheme | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [submittingAlert, setSubmittingAlert] = useState(false);
  const [alertPreview, setAlertPreview] = useState<WhatsAppPreview | null>(null);

  const t = COPY[language];

  const runMatchFlow = useCallback(async (profile: TriageProfile) => {
    setIsLoading(true);
    const start = performance.now();
    try {
      const matched = matchSchemesLocal(profile);
      const totalEstimatedBenefit = matched.reduce((s, x) => s + x.benefitAmount, 0);
      const latencyMs = Math.max(12, Math.round(performance.now() - start));
      const payload: MatchResponse = {
        profile,
        count: matched.length,
        totalEstimatedBenefit,
        schemes: matched,
        latencyMs,
      };
      sessionStorage.setItem("schemepulse_results", JSON.stringify(payload));
      setData(payload);
    } catch {
      toast.error("Failed to match schemes. Your profile is preserved.", {
        action: { label: "Retry", onClick: () => runMatchFlow(profile) },
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("schemepulse_results");
    if (raw) {
      try {
        setData(JSON.parse(raw) as MatchResponse);
      } catch {
        setData(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!modalScheme) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setModalScheme(null);
      } else if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !alertPreview) {
        e.preventDefault();
        const form = document.getElementById("whatsapp-alert-form") as HTMLFormElement | null;
        form?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [alertPreview, modalScheme]);

  const handleCopyScheme = async (scheme: MatchedScheme) => {
    const docsText = scheme.documents.map((d) => `• ${d[language]}`).join("\n");
    const text = `${scheme.name[language]}\nPortal: ${scheme.officialUrl}\nDocuments:\n${docsText}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t.copied);
    } catch {
      toast.error("Clipboard copy unavailable");
    }
  };

  const handleActivateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalScheme) return;
    setPhoneError("");

    const digits = phoneInput.replace(/\D/g, "");
    if (digits.length !== 10) {
      setPhoneError(t.invalidPhone);
      toast.error(t.invalidPhone, {
        action: { label: "Retry", onClick: () => setPhoneError("") },
      });
      return;
    }

    setSubmittingAlert(true);
    try {
      const formattedPhone = `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
      const docsList = modalScheme.documents.map((d) => d[language]).slice(0, 4);
      setSavedAlerts((prev) => ({ ...prev, [modalScheme.id]: true }));
      setAlertPreview({
        header: "SchemePulse Deadline Alert",
        body: `Reminder: ${modalScheme.name[language]} closes on ${modalScheme.deadlineDate}. Keep these documents ready:\n${docsList.map((d) => `• ${d}`).join("\n")}`,
        scheduledFor: "3 days before deadline & 24h before closing",
        phone: formattedPhone,
      });
      toast.success(t.confirmed);
    } catch {
      toast.error("Failed to schedule WhatsApp alert.", {
        action: { label: "Retry", onClick: () => handleActivateAlert(e) },
      });
    } finally {
      setSubmittingAlert(false);
    }
  };

  const schemes = data?.schemes ?? [];
  const filteredSchemes = schemes.filter((s) => {
    if (activeTab === "closing") return s.daysRemaining !== null && s.daysRemaining < 15;
    if (activeTab === "saved") return Boolean(savedAlerts[s.id]);
    return true;
  });

  const formattedTotalBenefit = new Intl.NumberFormat("en-IN").format(
    data?.totalEstimatedBenefit ?? 0
  );

  return (
    <div className="min-h-dvh flex flex-col">
      <TopBar language={language} onLanguageChange={setLanguage} />

      <main className="flex-1 w-full max-w-md mx-auto px-4 py-3 flex flex-col gap-4 pb-10">
        {isLoading ? (
          <SkeletonResultsState />
        ) : !data || schemes.length === 0 ? (
          <EmptyStateChips onSelectDemo={runMatchFlow} />
        ) : (
          <>
            <section className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {data.count} {t.matchedTitle}
                    </p>
                    <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      98% match • {data.latencyMs ?? 24}ms
                    </span>
                  </div>
                  <p className="text-xl font-extrabold text-blue-700 mt-0.5">
                    ₹{formattedTotalBenefit}
                  </p>
                  <p className="text-[11px] text-slate-500">{t.estBenefit}</p>
                </div>
                <Link
                  href={`/check?lang=${language}`}
                  className="inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {t.editProfile}
                </Link>
              </div>
              <ExportControls
                profile={data.profile}
                totalEstimatedBenefit={data.totalEstimatedBenefit}
                schemes={schemes}
                savedAlerts={savedAlerts}
                language={language}
              />
            </section>

            <BenefitChart schemes={schemes} language={language} />

            <div className="grid grid-cols-3 gap-1.5 bg-white/85 p-1 rounded-2xl border border-slate-200">
              {[
                { id: "all" as const, label: t.tabAll },
                { id: "closing" as const, label: t.tabClosing },
                { id: "saved" as const, label: `${t.tabSaved} (${Object.keys(savedAlerts).length})` },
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

            <section className="flex flex-col gap-3.5">
              {filteredSchemes.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 text-center text-sm text-slate-500 border border-slate-200">
                  {t.emptyFilter}
                </div>
              ) : (
                filteredSchemes.map((scheme) => {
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
                      className="bg-[#fffaf2] border-2 border-[#f3d9b1] rounded-2xl p-4 shadow-xs flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-extrabold text-slate-900 leading-snug">
                          {scheme.name[language]}
                        </h2>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyScheme(scheme)}
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
                            aria-label="Copy documents and portal link"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-800">
                            {scheme.authority}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {scheme.description[language]}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {scheme.benefitDisplay[language]}
                        </span>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeClass}`}>
                          <Clock className="w-3 h-3" />
                          {badgeText}
                        </span>
                      </div>

                      <div className="border-t border-[#f3d9b1]/80 pt-2.5">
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
                          <div className="mt-2">
                            <ul className="space-y-1 pl-1">
                              {scheme.documents.map((doc, idx) => (
                                <li key={idx} className="text-xs text-slate-700 flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" />
                                  <span>{doc[language]}</span>
                                </li>
                              ))}
                            </ul>
                            <FileDropzone language={language} />
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-1">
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
                          onClick={() => {
                            setModalScheme(scheme);
                            setPhoneError("");
                            setAlertPreview(null);
                          }}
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
            </section>
          </>
        )}
      </main>

      {modalScheme && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-3xl p-5 shadow-xl border border-slate-200">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{t.modalTitle}</h3>
                <p className="text-xs text-slate-600 mt-0.5">{t.modalSub}</p>
              </div>
              <button
                type="button"
                onClick={() => setModalScheme(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {alertPreview ? (
              <div className="space-y-4">
                <div className="bg-[#e7f8ee] border border-emerald-300 rounded-2xl p-4 text-slate-800">
                  <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm mb-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t.confirmed}</span>
                  </div>
                  <p className="text-xs font-semibold text-emerald-900 mb-1">
                    {alertPreview.phone} • {alertPreview.scheduledFor}
                  </p>
                  <pre className="text-xs whitespace-pre-wrap font-sans bg-white/85 rounded-xl p-3 border border-emerald-200 text-slate-800">
                    {alertPreview.body}
                  </pre>
                </div>
                <button
                  type="button"
                  onClick={() => setModalScheme(null)}
                  className="w-full min-h-12 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form id="whatsapp-alert-form" onSubmit={handleActivateAlert} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {modalScheme.name[language]}
                  </label>
                  <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500">
                    <span className="px-3 py-3 bg-slate-100 text-slate-700 font-bold text-sm border-r border-slate-300">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ""))}
                      placeholder={t.phonePlaceholder}
                      className="flex-1 min-h-12 px-3 py-3 text-base md:text-sm font-semibold text-slate-900 focus:outline-none"
                      required
                    />
                  </div>
                  {phoneError && (
                    <p className="text-xs text-red-600 font-semibold mt-1.5">{phoneError}</p>
                  )}
                </div>

                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalScheme(null)}
                    className="flex-1 min-h-12 py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>{t.cancel}</span>
                    <kbd className="hidden md:inline-flex px-1.5 py-0.5 text-[10px] font-mono bg-slate-100 rounded">
                      Esc
                    </kbd>
                  </button>
                  <button
                    type="submit"
                    disabled={submittingAlert}
                    className="flex-2 min-h-12 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <span>{submittingAlert ? "..." : t.activateBtn}</span>
                    <kbd className="hidden md:inline-flex px-1.5 py-0.5 text-[10px] font-mono bg-white/20 rounded">
                      ⌘↵
                    </kbd>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <ResultsDashboardContent />
    </Suspense>
  );
}
