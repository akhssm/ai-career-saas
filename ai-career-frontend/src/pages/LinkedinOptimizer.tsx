import { useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  Loader2,
  Sparkles,
  Upload,
  UserCheck,
} from "lucide-react";
import { useAppData } from "../context/AppContext";
import { server } from "../main";
import type { LinkedinData } from "../types";
import { getErrorMessage, toBase64 } from "../utils";

const LinkedinOptimizerPage = () => {
  const { user } = useAppData();
  const [mode, setMode] = useState<"resume" | "manual">("resume");
  const [targetRole, setTargetRole] = useState(user?.targetRole || "");
  const [company, setCompany] = useState("");
  const [headline, setHeadline] = useState("");
  const [about, setAbout] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [savedPdfBase64, setSavedPdfBase64] = useState("");
  const [result, setResult] = useState<LinkedinData | null>(null);
  const [copiedKey, setCopiedKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileChange(f: File) {
    if (f.type !== "application/pdf")
      return setError("Please upload a pdf file.");
    if (f.size > 5 * 1024 * 1024)
      return setError("File size should be less than 5MB.");
    setError("");
    setFile(f);
    setSavedPdfBase64("");
  }

  function copyText(key: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    toast.success("Copied");
    setTimeout(() => setCopiedKey(""), 1800);
  }

  async function handleSubmit() {
    setError("");
    setResult(null);

    if (!targetRole.trim()) {
      return setError("Target role is required.");
    }
    if (mode === "manual" && !headline.trim() && !about.trim()) {
      return setError("Enter your current LinkedIn headline or About summary.");
    }
    if (mode === "resume" && !file && !savedPdfBase64) {
      return setError("Upload your resume PDF or use your Master Resume.");
    }

    setLoading(true);
    try {
      const payload: {
        mode: "resume" | "manual";
        targetRole: string;
        company?: string;
        headline?: string;
        about?: string;
        pdfBase64?: string;
      } = {
        mode,
        targetRole: targetRole.trim(),
        company: company.trim() || undefined,
      };
      if (mode === "manual") {
        payload.headline = headline.trim();
        payload.about = about.trim();
      } else {
        payload.pdfBase64 = savedPdfBase64 || (await toBase64(file!));
      }

      const { data } = await axios.post(
        `${server}/api/ai/linkedin-optimize`,
        payload,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setResult(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to optimize LinkedIn profile"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <UserCheck size={20} className="text-sky-400" />
            LinkedIn &amp; Recruiter Outreach Optimizer
          </h1>
          <p className="text-white/40 text-sm">
            Generate SEO headlines, an impactful About section, and ready-to-send
            referral &amp; cold DMs.
          </p>
        </div>

        <div className="glass-card p-1.5 flex gap-1.5">
          {(["resume", "manual"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-all ${
                mode === m ? "btn-primary" : "text-white/45 hover:text-white"
              }`}
            >
              {m === "resume" ? "From Resume PDF" : "Paste Existing LinkedIn"}
            </button>
          ))}
        </div>

        <div className="glass-card p-6 flex flex-col gap-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-white/35 uppercase tracking-widest">
                Target Role
              </label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior React Developer"
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-white/35 uppercase tracking-widest">
                Target Company (Optional)
              </label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Razorpay, Swiggy"
                className="input-field"
              />
            </div>
          </div>

          {mode === "manual" && (
            <>
              <input
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Current LinkedIn Headline"
                className="input-field"
              />
              <textarea
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                rows={4}
                placeholder="Paste your current LinkedIn About summary..."
                className="input-field resize-y"
              />
            </>
          )}
        </div>

        {mode === "resume" && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) handleFileChange(f);
            }}
            onClick={() => fileRef.current?.click()}
            className="glass-card border-dashed border-white/15 flex flex-col items-center justify-center gap-3 py-8 px-4 cursor-pointer hover:border-indigo-500/40"
          >
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center">
              {file ? (
                <FileText size={22} className="text-emerald-400" />
              ) : (
                <Upload size={26} className="text-indigo-400" />
              )}
            </div>
            <div className="text-center">
              <p className="font-semibold text-white/80 text-sm">
                {file
                  ? file.name
                  : savedPdfBase64
                  ? `Using Master Resume: ${user?.defaultResumeName || "PDF"}`
                  : "Drop your resume here"}
              </p>
              <p className="text-white/35 text-xs mt-0.5">
                PDF only • max 5MB
              </p>
              {user?.defaultResumeBase64 && !savedPdfBase64 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                    setSavedPdfBase64(user.defaultResumeBase64!);
                    setError("");
                  }}
                  className="btn-primary px-3.5 py-1.5 rounded-full text-xs mt-2"
                >
                  Use Saved Master Resume ({user.defaultResumeName || "PDF"})
                </button>
              )}
            </div>
            <input
              type="file"
              ref={fileRef}
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChange(f);
                e.target.value = "";
              }}
            />
          </div>
        )}

        {error && (
          <p className="text-red-400 text-sm flex items-center gap-1.5">
            <AlertCircle size={14} /> {error}
          </p>
        )}

        {!loading && (
          <button
            type="button"
            onClick={handleSubmit}
            className="btn-primary py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Sparkles size={16} /> Optimize LinkedIn &amp; Outreach
          </button>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 size={32} className="text-indigo-400 animate-spin" />
            <p className="text-white/40 text-sm">
              Crafting your LinkedIn profile &amp; outreach messages...
            </p>
          </div>
        )}

        {result && !loading && (
          <div className="flex flex-col gap-4">
            <div className="glass-card p-6 flex flex-col gap-3">
              <p className="text-xs text-white/35 uppercase tracking-widest">
                SEO Headlines
              </p>
              {result.headlines?.map((h, i) => (
                <div
                  key={i}
                  className="bg-white/4 border border-white/8 rounded-xl px-4 py-3 flex items-center justify-between gap-3 text-sm text-white/85"
                >
                  <span>{h}</span>
                  <button
                    type="button"
                    onClick={() => copyText(`hl-${i}`, h)}
                    className="feature-pill gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedKey === `hl-${i}` ? (
                      <Check size={11} />
                    ) : (
                      <Copy size={11} />
                    )}
                    Copy
                  </button>
                </div>
              ))}
            </div>

            <div className="glass-card p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-white/35 uppercase tracking-widest">
                  About Summary
                </p>
                <button
                  type="button"
                  onClick={() => copyText("about", result.about)}
                  className="feature-pill gap-1 cursor-pointer"
                >
                  {copiedKey === "about" ? (
                    <Check size={11} />
                  ) : (
                    <Copy size={11} />
                  )}
                  Copy
                </button>
              </div>
              <p className="text-sm text-white/75 leading-relaxed whitespace-pre-line">
                {result.about}
              </p>
              {result.keywords?.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {result.keywords.map((kw) => (
                    <span key={kw} className="feature-pill text-emerald-300">
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card p-6 flex flex-col gap-4">
              <p className="text-xs text-white/35 uppercase tracking-widest">
                Ready-to-Send Outreach Messages
              </p>
              {(
                [
                  {
                    key: "referralDM",
                    label: "Referral Request DM",
                    text: result.outreachMessages?.referralDM,
                  },
                  {
                    key: "recruiterColdEmail",
                    label: "Recruiter Cold Email",
                    text: result.outreachMessages?.recruiterColdEmail,
                  },
                  {
                    key: "thankYouNote",
                    label: "Post-Interview Thank-You Note",
                    text: result.outreachMessages?.thankYouNote,
                  },
                ] as const
              )
                .filter((m) => m.text)
                .map((m) => (
                  <div
                    key={m.key}
                    className="bg-white/4 border border-white/8 rounded-xl p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-indigo-300">
                        {m.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(m.key, m.text)}
                        className="feature-pill gap-1 cursor-pointer"
                      >
                        {copiedKey === m.key ? (
                          <Check size={11} />
                        ) : (
                          <Copy size={11} />
                        )}
                        Copy
                      </button>
                    </div>
                    <p className="text-xs text-white/70 leading-relaxed whitespace-pre-line">
                      {m.text}
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LinkedinOptimizerPage;
