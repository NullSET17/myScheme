"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Sparkles } from "lucide-react";
import { TriageProfile, SchemeItem } from "@/lib/mock-data";
import { Language } from "@/components/TopBar";

export const DEMO_PROFILE_CHIPS: { label: string; profile: TriageProfile }[] = [
  {
    label: "Karnataka • Female • Student",
    profile: {
      region: "Karnataka",
      gender: "female",
      age: 21,
      conditionalAttributes: { isStudent: true, isMarried: false, educationLevel: "College / UG" },
      annualIncome: "1L-2.5L",
    },
  },
  {
    label: "All India • Male • Age 65+",
    profile: {
      region: "All India",
      gender: "male",
      age: 65,
      conditionalAttributes: { isStudent: false, isMarried: false },
      annualIncome: "<1L",
    },
  },
  {
    label: "Karnataka • Female • < ₹2.5L",
    profile: {
      region: "Karnataka",
      gender: "female",
      age: 32,
      conditionalAttributes: { isStudent: false, isMarried: true },
      annualIncome: "1L-2.5L",
    },
  },
];

export function EmptyStateChips({
  onSelectDemo,
}: {
  onSelectDemo: (profile: TriageProfile) => void;
}) {
  return (
    <section className="bg-white border border-blue-100 rounded-3xl p-6 text-center shadow-xs space-y-4">
      <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
        <Sparkles className="w-5 h-5" />
      </div>
      <div>
        <h2 className="text-base font-extrabold text-slate-900">
          No active profile or matched schemes yet
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Try a 1-tap demo profile below to see instant eligibility results:
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        {DEMO_PROFILE_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => onSelectDemo(chip.profile)}
            className="min-h-11 px-4 py-2.5 rounded-2xl bg-[#fffaf2] border-2 border-[#f3d9b1] hover:border-amber-500 hover:bg-[#fff4e0] text-xs font-bold text-slate-900 transition-all cursor-pointer"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
}

export function SkeletonResultsState() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading matched schemes">
      <div className="grid grid-cols-3 gap-2">
        {["1. Age", "2. Life Stage", "3. Income"].map((step) => (
          <div
            key={step}
            className="h-9 rounded-full bg-blue-100/80 flex items-center justify-center text-[11px] font-bold text-blue-700"
          >
            {step}
          </div>
        ))}
      </div>

      {[1, 2, 3].map((idx) => (
        <div
          key={idx}
          className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
        >
          <div className="flex justify-between gap-3">
            <div className="h-5 w-2/3 bg-slate-200 rounded-md" />
            <div className="h-5 w-14 bg-blue-100 rounded-md" />
          </div>
          <div className="h-3.5 w-full bg-slate-100 rounded-md" />
          <div className="flex justify-between">
            <div className="h-4 w-24 bg-slate-200 rounded-md" />
            <div className="h-6 w-28 bg-amber-100 rounded-full" />
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div className="h-11 bg-orange-100 rounded-xl" />
            <div className="h-11 bg-emerald-100 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function BenefitChart({
  schemes,
  language,
}: {
  schemes: Array<SchemeItem & { daysRemaining: number | null }>;
  language: Language;
}) {
  const chartData = schemes
    .filter((s) => typeof s.benefitAmount === "number" && s.benefitAmount > 0)
    .slice(0, 5)
    .map((s) => ({
      name: s.name[language].split(" ").slice(0, 2).join(" "),
      benefit: s.benefitAmount,
    }));

  if (chartData.length === 0) return null;

  return (
    <section className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs">
      <p className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-3">
        Annual Benefit Breakdown (₹)
      </p>
      <div className="w-full h-44">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#475569" }} />
            <YAxis tick={{ fontSize: 10, fill: "#475569" }} width={48} />
            <Tooltip
              formatter={(value: unknown) => [`₹${Number(value).toLocaleString("en-IN")}`, "Benefit"]}
            />
            <Bar dataKey="benefit" fill="#2563eb" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
