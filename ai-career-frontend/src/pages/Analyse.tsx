import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Download,
  Loader2,
  Sparkles,
  Target,
  Upload,
  Wand2,
  XCircle,
} from "lucide-react";
import { server } from "../main";
import { useAppData } from "../context/AppContext";
import { ScoreRing } from "../ring";
import type { Analysis } from "../types";
import {
  createSampleResumePDFBase64,
  downloadReport,
  getErrorMessage,
  prioBg,
  prioColor,
  scoreBar,
  scoreColor,
  toBase64,
} from "../utils";

const AnalysePage = () => {
  const { user } = useAppData();
  const navigate = useNavigate();
  const [result, setResult] = useState<Analysis | null>(null);
  const [lastPdfBase64, setLastPdfBase64] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fileRef = useRef<HTMLInputElement>(null);

  async function runAnalysis(pdfBase64: string, fileName: string) {
    setError("");
    setLoading(true);
    setResult(null);
    setLastPdfBase64(pdfBase64);
    try {
      const { data } = await axios.post(
        `${server}/api/ai/analyse`,
        {
          pdfBase64,
          jobDescription: jobDescription.trim() || undefined,
          fileName,
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setResult(data);
    } catch (error: unknown) {
      setError(getErrorMessage(error, "Analysis Failed. Please try again"));
    } finally {
      setLoading(false);
    }
  }

  async function handleFile(file: File) {
    if (file.type !== "application/pdf")
      return setError("Please upload a pdf file.");
    if (file.size > 5 * 1024 * 1024)
      return setError("File size should be less than 5MB.");

    const pdfBase64 = await toBase64(file);
    await runAnalysis(pdfBase64, file.name);
  }

  async function handleSampleDemo() {
    const samplePdf = await createSampleResumePDFBase64();
    await runAnalysis(samplePdf, "Sample_Engineer_Resume.pdf");
  }

  function handleFixAndRebuild() {
    if (!result || !lastPdfBase64) return;
    const notesParts: string[] = [];
    if (result.jdMatch?.missingKeywords?.length) {
      notesParts.push(
        `Missing JD keywords to incorporate naturally where accurate: ${result.jdMatch.missingKeywords.join(
          ", "
        )}`
      );
    }
    if (result.jdMatch?.tailoredTips?.length) {
      notesParts.push(
        `Tailoring tips: ${result.jdMatch.tailoredTips.join("; ")}`
      );
    }
    if (result.suggestions?.length) {
      notesParts.push(
        `ATS improvements to fix: ${result.suggestions
          .slice(0, 5)
          .map((s) => `${s.category}: ${s.recommendation}`)
          .join(" | ")}`
      );
    }

    navigate("/resumebuilder", {
      state: {
        fixContext: {
          pdfBase64: lastPdfBase64,
          feedbackNotes: notesParts.join("\n"),
          atsScore: result.atsScore,
        },
      },
    });
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  };

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <div className="glass-card p-5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-xs text-white/40 uppercase tracking-widest flex items-center gap-1.5">
              <Target size={12} className="text-indigo-400" />
              Target Job Description (Optional)
            </label>
            <span className="text-[11px] text-white/30">
              Paste a JD for keyword-gap matching
            </span>
          </div>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={3}
            placeholder="Paste the job posting requirements here to check matched & missing keywords..."
            className="input-field resize-y"
          />
        </div>

        <div
          onDrop={onDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
          className="glass-card border-dashed border-white/15 flex flex-col items-center justify-center gap-3 py-10 px-4 cursor-pointer hover:border-indigo-500/40 hover:bg-white/2 transition-all duration-300 group"
        >
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border-dashed border-indigo-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Upload size={32} className="text-indigo-400" />
          </div>
          <div className="text-center">
            <p className="font-semibold text-white/80">
              {result ? "Analyse another resume" : "Drop your resume here"}
            </p>
            <p className="text-white/35 text-sm mt-0.5">
              or click to browse • PDF only • max 5MB
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 mt-1">
            {user?.defaultResumeBase64 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  runAnalysis(
                    user.defaultResumeBase64!,
                    user.defaultResumeName || "Master_Resume.pdf"
                  );
                }}
                className="btn-primary px-4 py-2 rounded-full text-xs"
              >
                Use Saved Master Resume ({user.defaultResumeName || "PDF"})
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSampleDemo();
              }}
              className="feature-pill gap-1.5 px-3.5 py-2 cursor-pointer hover:border-white/25 hover:text-white"
            >
              <Sparkles size={12} className="text-emerald-400" /> Try with Sample
              Resume
            </button>
          </div>
          {error && (
            <p className="text-red-400 text-sm flex items-center gap-1.5">
              <AlertCircle size={14} /> {error}
            </p>
          )}
        </div>

        <input
          type="file"
          ref={fileRef}
          accept=".pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 size={36} className="text-indigo-400 animate-spin" />
            <p className="text-white/40 text-sm">Analysing your resume...</p>
          </div>
        )}

        {result && !loading && (
          <div className="flex flex-col gap-4">
            <div className="glass-card p-6 flex items-center justify-between gap-6 flex-wrap">
              <div className="flex items-center gap-6 flex-wrap flex-1 min-w-[240px]">
                <div className="relative flex items-center justify-center">
                  <ScoreRing score={result.atsScore} />
                  <div className="absolute flex flex-col items-center">
                    <span
                      className={`text-2xl font-black ${scoreColor(
                        result.atsScore
                      )}`}
                    >
                      {result.atsScore}
                    </span>
                    <span className="text-[10px] text-white/30">ATS</span>
                  </div>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <p className="font-semibold mb-1">Overall Score</p>
                  <p className="text-white/45 text-sm leading-relaxed">
                    {result.summary}
                  </p>
                </div>
              </div>

              {lastPdfBase64 && (
                <button
                  type="button"
                  onClick={handleFixAndRebuild}
                  className="btn-primary px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 shrink-0"
                >
                  <Wand2 size={14} /> Fix Issues & Rebuild Resume{" "}
                  <ArrowRight size={13} />
                </button>
              )}
            </div>

            {result.jdMatch && (
              <div className="glass-card p-6 flex flex-col gap-4 border-indigo-500/25">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <p className="text-xs text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                    <Briefcase size={12} className="text-indigo-400" /> Job
                    Description Match
                  </p>
                  <span
                    className={`text-xl font-black ${scoreColor(
                      result.jdMatch.score
                    )}`}
                  >
                    {result.jdMatch.score}%
                  </span>
                </div>

                {result.jdMatch.matchedKeywords?.length > 0 && (
                  <div>
                    <p className="text-xs text-emerald-400/80 mb-2">
                      Matched Keywords
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.jdMatch.matchedKeywords.map((kw) => (
                        <span
                          key={kw}
                          className="feature-pill border-emerald-500/30 text-emerald-300"
                        >
                          <CheckCircle2 size={11} /> {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {result.jdMatch.missingKeywords?.length > 0 && (
                  <div>
                    <p className="text-xs text-amber-400/80 mb-2">
                      Missing Keywords (click any skill to generate a 7-day
                      prep roadmap)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.jdMatch.missingKeywords.map((kw) => (
                        <Link
                          key={kw}
                          to={`/roadmap?skill=${encodeURIComponent(kw)}`}
                          className="feature-pill border-amber-500/30 text-amber-300 hover:border-amber-400/60 hover:text-amber-200 transition-colors"
                        >
                          <XCircle size={11} /> {kw} →
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {result.jdMatch.tailoredTips?.length > 0 && (
                  <div className="flex flex-col gap-1.5 pt-1">
                    <p className="text-xs text-white/40">Tailoring Tips</p>
                    {result.jdMatch.tailoredTips.map((tip, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 text-sm text-white/65"
                      >
                        <ChevronRight
                          size={14}
                          className="text-indigo-400 shrink-0 mt-0.5"
                        />
                        {tip}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="glass-card p-6 flex flex-col gap-4">
              <p className="text-xs text-white/30 uppercase tracking-widest">
                Score Breakdown
              </p>
              {Object.entries(result.scoreBreakdown).map(([key, val]) => (
                <div className="flex flex-col gap-1.5" key={key}>
                  <div className="flex justify-between text-sm">
                    <span className="text-white/60 capitalize">{key}</span>
                    <span className={`font-semibold ${scoreColor(val.score)}`}>
                      {val.score}
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-linear-to-r ${scoreBar(
                        val.score
                      )} rounded-full transition-all duration-700`}
                      style={{ width: `${val.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-white/35">{val.feedback}</p>
                </div>
              ))}
            </div>

            <div className="glass-card p-6 flex flex-col gap-3">
              <p className="text-xs text-white/30 uppercase tracking-widest">
                Strengths
              </p>
              {result.strengths.map((s, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-sm text-white/60"
                >
                  <CheckCircle2
                    size={14}
                    className="text-emerald-400 shrink-0 mt-0.5"
                  />{" "}
                  {s}
                </div>
              ))}
            </div>

            <div className="glass-card p-6 flex flex-col gap-4">
              <p className="text-xs text-white/30 uppercase tracking-widest">
                Suggestions
              </p>
              {result.suggestions.map((s, i) => (
                <div
                  key={i}
                  className={`p-4 rounded-xl border flex flex-col gap-2 ${
                    prioBg[s.priority]
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-white/80">
                      {s.category}
                    </span>
                    <span
                      className={`text-[11px] font-bold uppercase tracking-widest ${
                        prioColor[s.priority]
                      }`}
                    >
                      {s.priority}
                    </span>
                  </div>
                  <p className="text-sm text-white/50">{s.issue}</p>
                  <div className="flex items-start gap-2 text-sm text-white/70">
                    <ChevronRight
                      size={14}
                      className="shrink-0 mt-0.5 text-indigo-400"
                    />
                    {s.recommendation}
                  </div>
                </div>
              ))}

              <button
                onClick={() => downloadReport(result)}
                className="btn-primary flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-semibold"
              >
                <Download size={16} /> Download Report
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalysePage;
