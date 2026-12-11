"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { FileCheck2, Trash2, UploadCloud } from "lucide-react";
import { Language } from "@/components/TopBar";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "text/plain",
]);

const LABELS: Record<
  Language,
  {
    dropText: string;
    hint: string;
    invalidType: string;
    tooLarge: string;
    staged: string;
    remove: string;
  }
> = {
  en: {
    dropText: "Tap or drop document to stage (PDF, PNG, JPG, TXT)",
    hint: "Max 4 MB per file",
    invalidType: "Unsupported file type. Use PDF, PNG, JPG, or TXT.",
    tooLarge: "File exceeds 4 MB limit.",
    staged: "Document staged",
    remove: "Remove",
  },
  kn: {
    dropText: "ದಾಖಲೆಯನ್ನು ಸೇರಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ ಅಥವಾ ಎಳೆಯಿರಿ (PDF, PNG, JPG, TXT)",
    hint: "ಗರಿಷ್ಠ 4 MB",
    invalidType: "ಬೆಂಬಲಿಸದ ಫೈಲ್ ಪ್ರಕಾರ. PDF, PNG, JPG, ಅಥವಾ TXT ಬಳಸಿ.",
    tooLarge: "ಫೈಲ್ 4 MB ಮಿತಿಯನ್ನು ಮೀರಿದೆ.",
    staged: "ದಾಖಲೆ ಸಿದ್ಧವಾಗಿದೆ",
    remove: "ತೆಗೆದುಹಾಕಿ",
  },
  hi: {
    dropText: "दस्तावेज़ जोड़ने के लिए टैप करें या ड्रॉप करें (PDF, PNG, JPG, TXT)",
    hint: "अधिकतम 4 MB",
    invalidType: "असमर्थित फ़ाइल प्रकार। PDF, PNG, JPG, या TXT का उपयोग करें।",
    tooLarge: "फ़ाइल 4 MB सीमा से अधिक है।",
    staged: "दस्तावेज़ तैयार है",
    remove: "हटाएं",
  },
};

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function FileDropzone({ language }: { language: Language }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const t = LABELS[language];

  const handleFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    const valid: File[] = [];
    Array.from(incoming).forEach((file) => {
      if (!ALLOWED_MIME.has(file.type)) {
        toast.error(`${file.name}: ${t.invalidType}`);
        return;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name}: ${t.tooLarge}`);
        return;
      }
      valid.push(file);
    });
    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
      toast.success(t.staged);
    }
  };

  return (
    <div className="mt-3 space-y-2">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`min-h-11 rounded-xl border-2 border-dashed p-3 text-center transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${
          isDragging
            ? "border-blue-500 bg-blue-50/70"
            : "border-amber-300 bg-white/80 hover:border-amber-500"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.txt"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <div className="flex flex-col items-center gap-1">
          <UploadCloud className="w-4 h-4 text-amber-700" />
          <p className="text-[11px] font-bold text-slate-800">{t.dropText}</p>
          <p className="text-[10px] text-slate-500">{t.hint}</p>
        </div>
      </div>

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold text-slate-800 truncate">
                  {file.name}
                </span>
                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                  {formatBytes(file.size)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                className="min-h-11 px-2 text-xs font-bold text-red-600 hover:text-red-700 inline-flex items-center gap-1 cursor-pointer"
                aria-label={`${t.remove} ${file.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
