"use client";

import { toast } from "sonner";
import { Copy, Download } from "lucide-react";
import { Language } from "@/components/TopBar";
import { SchemeItem, TriageProfile } from "@/lib/mock-data";

type MatchedScheme = SchemeItem & { daysRemaining: number | null };

interface ExportControlsProps {
  profile: TriageProfile;
  totalEstimatedBenefit: number;
  schemes: MatchedScheme[];
  savedAlerts: Record<string, boolean>;
  language: Language;
}

export function ExportControls({
  profile,
  totalEstimatedBenefit,
  schemes,
  savedAlerts,
  language,
}: ExportControlsProps) {
  const buildMarkdown = () => {
    const lines = [
      `# SchemePulse Eligibility Report`,
      ``,
      `**Profile:** ${profile.region} | ${profile.gender} | Age ${profile.age} | Income ${profile.annualIncome}`,
      `**Matched Schemes:** ${schemes.length}`,
      `**Total Estimated Annual Benefit:** ₹${totalEstimatedBenefit.toLocaleString("en-IN")}`,
      ``,
      `## Matched Schemes`,
      ...schemes.flatMap((s) => {
        const deadline =
          s.daysRemaining !== null ? `${s.deadlineDate} (${s.daysRemaining} days left)` : "Ongoing";
        const alertStatus = savedAlerts[s.id] ? "Active ✓" : "Not set";
        return [
          `### ${s.name[language]} (${s.authority})`,
          `- **Benefit:** ${s.benefitDisplay[language]}`,
          `- **Deadline:** ${deadline}`,
          `- **WhatsApp Alert:** ${alertStatus}`,
          `- **Apply Official:** ${s.officialUrl}`,
          `- **Required Documents:** ${s.documents.map((d) => d[language]).join(", ")}`,
          ``,
        ];
      }),
    ];
    return lines.join("\n");
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      toast.success("Eligibility summary copied as Markdown");
    } catch {
      toast.error("Clipboard access failed. Please use Download Report.");
    }
  };

  const handleDownload = (format: "md" | "json") => {
    const content =
      format === "md"
        ? buildMarkdown()
        : JSON.stringify(
            {
              profile,
              totalEstimatedBenefit,
              matchedCount: schemes.length,
              schemes: schemes.map((s) => ({
                id: s.id,
                name: s.name[language],
                authority: s.authority,
                benefit: s.benefitDisplay[language],
                deadline: s.deadlineDate,
                daysRemaining: s.daysRemaining,
                documents: s.documents.map((d) => d[language]),
                officialUrl: s.officialUrl,
                whatsappAlertActive: Boolean(savedAlerts[s.id]),
              })),
            },
            null,
            2
          );

    const blob = new Blob([content], {
      type: format === "md" ? "text/markdown;charset=utf-8" : "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schemepulse-report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  };

  return (
    <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
      <button
        type="button"
        onClick={handleCopyMarkdown}
        className="min-h-11 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <Copy className="w-3.5 h-3.5" />
        <span>Copy Markdown</span>
      </button>
      <button
        type="button"
        onClick={() => handleDownload("md")}
        className="min-h-11 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        <span>.md</span>
      </button>
      <button
        type="button"
        onClick={() => handleDownload("json")}
        className="min-h-11 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        <span>.json</span>
      </button>
    </div>
  );
}
