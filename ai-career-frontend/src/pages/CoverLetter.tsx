import { useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useAppData } from "../context/AppContext";
import {
  AiErrorBanner,
  AiPageHeader,
  MasterResumeButton,
} from "../components/AiHelpers";
import {
  BookmarkPlus,
  Check,
  Copy,
  Download,
  FileText,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { server } from "../main";
import type { CoverLetterData } from "../types";
import { downloadCoverLetterPDF, getErrorMessage, toBase64 } from "../utils";

const TONES = ["Professional", "Enthusiastic", "Concise", "Executive"] as const;

const CoverLetterPage = () => {
  const { user, refreshUser } = useAppData();
  const [mode, setMode] = useState<"resume" | "manual">("resume");
  const [targetRole, setTargetRole] = useState(user?.targetRole || "");
  const [company, setCompany] = useState("");
  const [tone, setTone] = useState<string>("Professional");
  const [jobDescription, setJobDescription] = useState("");
  const [background, setBackground] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [savedPdfBase64, setSavedPdfBase64] = useState("");
  const [result, setResult] = useState<CoverLetterData | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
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

  async function saveToTracker() {
    if (!targetRole.trim() || !company.trim()) return;
    try {
      await axios.post(
        `${server}/api/applications`,
        {
          role: targetRole.trim(),
          company: company.trim(),
          status: "saved",
          notes: "Cover letter generated in CareerAI",
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      toast.success("Saved to Job Tracker");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not save to tracker"));
    }
  }

  async function handleSubmit() {
    setError("");
    setResult(null);

    if (!targetRole.trim() || !company.trim()) {
      return setError("Target role and company are required.");
    }
    if (mode === "manual" && !background.trim()) {
      return setError("Please enter your background and key achievements.");
    }
    if (mode === "resume" && !file && !savedPdfBase64) {
      return setError("Please upload your resume PDF.");
    }

    setLoading(true);
    try {
      const payload: {
        mode: "resume" | "manual";
        targetRole: string;
        company: string;
        tone: string;
        jobDescription?: string;
        background?: string;
        pdfBase64?: string;
      } = {
        mode,
        targetRole: targetRole.trim(),
        company: company.trim(),
        tone,
        jobDescription: jobDescription.trim() || undefined,
      };
      if (mode === "manual") {
        payload.background = background.trim();
      } else {
        payload.pdfBase64 = savedPdfBase64 || (await toBase64(file!));
      }

      const { data } = await axios.post(
        `${server}/api/ai/cover-letter`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      setResult(data);
      refreshUser();
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to generate cover letter."));
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (!result) return;
    const text = [
      result.subject,
      "",
      result.greeting,
      "",
      result.opening,
      "",
      ...(result.bodyParagraphs || []),
      "",
      result.closing,
      "",
      result.signOff,
    ].join("\n");

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <AiPageHeader
          icon={FileText}
          iconColor="text-sky-400"
          title="AI Cover Letter Writer"
          subtitle="Draft a tailored, concise cover letter matched to your target role, company, and job description."
        />
        <div className="glass-card p-1.5 flex gap-1.5">
          {(["resume", "manual"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setError("");
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                mode === m ? "btn-primary" : "text-white/40 hover:text-white/70"
              }`}
            >
              {m === "resume" ? "Use Resume PDF" : "Enter Background Manually"}
            </button>
          ))}
        </div>

        <div className="glass-card p-6 flex flex-col gap-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-white/30 uppercase tracking-widest">
                Target Role
              </label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full-Stack Engineer"
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-white/30 uppercase tracking-widest">
                Company
              </label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g. Stripe"
                className="input-field"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-white/30 uppercase tracking-widest">
              Tone
            </label>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                    tone === t
                      ? "btn-primary"
                      : "bg-white/5 text-white/50 hover:text-white"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-white/30 uppercase tracking-widest">
              Job Description (Optional)
            </label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              rows={3}
              placeholder="Paste the job posting to tailor the cover letter..."
              className="input-field resize-y"
            />
          </div>

          {mode === "manual" && (
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-white/30 uppercase tracking-widest">
                Your Background & Achievements
              </label>
              <textarea
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                rows={4}
                placeholder="Describe your experience, key projects, and measurable achievements..."
                className="input-field resize-y"
              />
            </div>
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
            className="glass-card border-dashed border-white/15 flex flex-col items-center justify-center gap-3 py-8 cursor-pointer hover:border-indigo-500/40 transition-all"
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
              <div className="mt-2 flex justify-center">
                <MasterResumeButton
                  hasMasterResume={user?.hasMasterResume}
                  resumeName={user?.defaultResumeName}
                  onLoaded={({ defaultResumeBase64 }) => {
                    setFile(null);
                    setSavedPdfBase64(defaultResumeBase64);
                    setError("");
                  }}
                />
              </div>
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

        <AiErrorBanner error={error} />

        {!loading && (
          <button
            type="button"
            onClick={handleSubmit}
            className="btn-primary py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Sparkles size={16} /> Generate Cover Letter
          </button>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 size={32} className="text-indigo-400 animate-spin" />
            <p className="text-white/40 text-sm">
              Crafting your tailored cover letter...
            </p>
          </div>
        )}

        {result && !loading && (
          <div className="glass-card p-6 md:p-8 flex flex-col gap-5">
            <div className="flex items-center justify-between flex-wrap gap-3 border-b border-white/8 pb-4">
              <div>
                <p className="text-xs text-indigo-300 uppercase tracking-widest">
                  Subject
                </p>
                <p className="text-sm font-semibold text-white mt-0.5">
                  {result.subject}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={saveToTracker}
                  className="feature-pill gap-1.5 cursor-pointer hover:border-indigo-400/40 hover:text-white"
                >
                  <BookmarkPlus size={12} className="text-indigo-400" /> Save
                  to Tracker
                </button>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="feature-pill gap-1.5 cursor-pointer hover:border-white/25 hover:text-white"
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={() => downloadCoverLetterPDF(result)}
                  className="btn-primary px-4 py-1.5 rounded-full text-xs flex items-center gap-1.5"
                >
                  <Download size={12} /> PDF
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4 text-sm text-white/75 leading-relaxed whitespace-pre-line">
              <p>{result.greeting}</p>
              <p>{result.opening}</p>
              {result.bodyParagraphs?.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              <p>{result.closing}</p>
              <p className="text-white/90 font-medium">{result.signOff}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CoverLetterPage;
