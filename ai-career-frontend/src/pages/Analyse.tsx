import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Download,
  Loader2,
  ScanText,
  Sparkles,
  Target,
  Upload,
  Wand2,
  XCircle,
} from "lucide-react";
import { server } from "../main";
import { useAppData } from "../context/AppContext";
import {
  AiErrorBanner,
  AiPageHeader,
  MasterResumeButton,
} from "../components/AiHelpers";
import { DonutChart, VerticalBarChart } from "../components/Charts";
import { ScoreRing } from "../ring";
import type { Analysis, XyzBulletCoachResult } from "../types";
import toast from "react-hot-toast";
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
  const { user, refreshUser } = useAppData();
  const navigate = useNavigate();
  const [result, setResult] = useState<Analysis | null>(null);
  const [lastPdfBase64, setLastPdfBase64] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [xrayTab, setXrayTab] = useState<"engines" | "raw" | "bullets">("engines");
  const [activeBullet, setActiveBullet] = useState("");
  const [xyzMetric, setXyzMetric] = useState("");
  const [xyzAction, setXyzAction] = useState("");
  const [xyzLoading, setXyzLoading] = useState(false);
  const [xyzOut, setXyzOut] = useState<XyzBulletCoachResult | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);

  async function runBulletCoach() {
    if (!activeBullet || !xyzMetric.trim() || !xyzAction.trim()) {
      toast.error("Provide your real metric [Y] and action [Z] first.");
      return;
    }
    setXyzLoading(true);
    setXyzOut(null);
    try {
      const { data } = await axios.post(
        `${server}/api/ai/xyz-bullet`,
        {
          originalBullet: activeBullet,
          metricOutcome: xyzMetric.trim(),
          engineeringAction: xyzAction.trim(),
          targetRole: user?.targetRole || "",
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setXyzOut(data);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to rewrite bullet"));
    } finally {
      setXyzLoading(false);
    }
  }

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
      refreshUser();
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
        <AiPageHeader
          icon={ScanText}
          title="ATS & Job Description Analyser"
          subtitle="Check your ATS score, keyword gaps against any job posting, and rebuild your resume in 1 click."
        />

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
            <MasterResumeButton
              hasMasterResume={user?.hasMasterResume}
              resumeName={user?.defaultResumeName}
              onLoaded={({ defaultResumeBase64, defaultResumeName }) =>
                runAnalysis(defaultResumeBase64, defaultResumeName)
              }
            />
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
        </div>

        <AiErrorBanner error={error} />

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

            {/* Visual Analytics: Pie/Donut + Vertical Bar Graph */}
            <div className="grid md:grid-cols-2 gap-4">
              <div className="glass-card p-6 flex flex-col gap-4">
                <p className="text-xs text-white/40 uppercase tracking-widest">
                  {result.jdMatch
                    ? "JD Keyword Coverage Pie"
                    : "ATS Pillar Weight Share"}
                </p>
                {result.jdMatch ? (
                  <DonutChart
                    centerValue={`${result.jdMatch.score}%`}
                    centerSubLabel="JD Match"
                    segments={[
                      {
                        label: "Matched Keywords",
                        value: result.jdMatch.matchedKeywords?.length || 0,
                        color: "#34d399",
                      },
                      {
                        label: "Missing Keywords",
                        value: result.jdMatch.missingKeywords?.length || 0,
                        color: "#f59e0b",
                      },
                    ]}
                  />
                ) : (
                  <DonutChart
                    centerValue={`${result.atsScore}%`}
                    centerSubLabel="Overall ATS"
                    segments={[
                      {
                        label: "Formatting",
                        value: result.scoreBreakdown.formatting.score,
                        color: "#6366f1",
                      },
                      {
                        label: "Keywords",
                        value: result.scoreBreakdown.keywords.score,
                        color: "#34d399",
                      },
                      {
                        label: "Structure",
                        value: result.scoreBreakdown.structure.score,
                        color: "#38bdf8",
                      },
                      {
                        label: "Readability",
                        value: result.scoreBreakdown.readability.score,
                        color: "#f472b6",
                      },
                    ]}
                  />
                )}
              </div>

              <div className="glass-card p-6 flex flex-col gap-3">
                <p className="text-xs text-white/40 uppercase tracking-widest">
                  ATS Category Bar Graph
                </p>
                <VerticalBarChart
                  bars={[
                    {
                      label: "Format",
                      value: result.scoreBreakdown.formatting.score,
                      max: 100,
                      color: "linear-gradient(180deg, #6366f1 0%, #818cf8 100%)",
                    },
                    {
                      label: "Keywords",
                      value: result.scoreBreakdown.keywords.score,
                      max: 100,
                      color: "linear-gradient(180deg, #10b981 0%, #34d399 100%)",
                    },
                    {
                      label: "Structure",
                      value: result.scoreBreakdown.structure.score,
                      max: 100,
                      color: "linear-gradient(180deg, #0ea5e9 0%, #38bdf8 100%)",
                    },
                    {
                      label: "Readable",
                      value: result.scoreBreakdown.readability.score,
                      max: 100,
                      color: "linear-gradient(180deg, #ec4899 0%, #f472b6 100%)",
                    },
                  ]}
                />
              </div>
            </div>

            {/* Enterprise ATS Parser X-Ray Simulator */}
            <div className="glass-card p-6 flex flex-col gap-4 border-indigo-500/20">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-xs text-indigo-300 uppercase tracking-widest font-semibold">
                    Enterprise ATS X-Ray Simulator
                  </p>
                  <p className="text-xs text-white/45 mt-0.5">
                    Inspect how Workday, Taleo &amp; Greenhouse parse your PDF &amp; audit weak bullets.
                  </p>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {(
                    [
                      { id: "engines", label: "Parser Engines" },
                      { id: "raw", label: "Raw Text Stream" },
                      { id: "bullets", label: "XYZ Bullet Audit" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setXrayTab(t.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        xrayTab === t.id
                          ? "btn-primary"
                          : "bg-white/5 text-white/55 hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {xrayTab === "engines" && (
                <div className="grid sm:grid-cols-2 gap-3">
                  {(
                    result.atsParserXray?.engines || [
                      {
                        name: "Workday / Taleo",
                        status: result.scoreBreakdown.formatting.score >= 80 ? "PASS" : "WARN",
                        score: result.scoreBreakdown.formatting.score,
                        note: result.scoreBreakdown.formatting.feedback,
                      },
                      {
                        name: "Greenhouse / Lever",
                        status: result.scoreBreakdown.keywords.score >= 75 ? "PASS" : "WARN",
                        score: result.scoreBreakdown.keywords.score,
                        note: result.scoreBreakdown.keywords.feedback,
                      },
                    ]
                  ).map((eng) => (
                    <div
                      key={eng.name}
                      className="rounded-xl bg-white/4 border border-white/8 p-4 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white/90">
                          {eng.name}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            eng.status === "PASS"
                              ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-300"
                              : eng.status === "FAIL"
                              ? "bg-red-500/15 border-red-400/35 text-red-300"
                              : "bg-amber-500/15 border-amber-400/35 text-amber-300"
                          }`}
                        >
                          {eng.status} &bull; {eng.score}%
                        </span>
                      </div>
                      <p className="text-xs text-white/55 leading-relaxed">
                        {eng.note}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {xrayTab === "raw" && (
                <div className="flex flex-col gap-3">
                  {result.atsParserXray?.detectedFields && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      {Object.entries(result.atsParserXray.detectedFields).map(
                        ([k, v]) => (
                          <div
                            key={k}
                            className="bg-white/4 border border-white/8 rounded-xl px-3 py-2"
                          >
                            <span className="text-white/35 uppercase text-[10px] block">
                              {k}
                            </span>
                            <span className="text-white/85 font-semibold truncate block">
                              {String(v)}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  )}
                  <pre className="bg-black/35 border border-white/10 rounded-xl p-4 text-xs text-emerald-200/85 font-mono whitespace-pre-wrap leading-relaxed">
                    {result.atsParserXray?.rawExtractedText ||
                      `${result.summary}\n\nFormatting: ${result.scoreBreakdown.formatting.feedback}\nStructure: ${result.scoreBreakdown.structure.feedback}`}
                  </pre>
                </div>
              )}

              {xrayTab === "bullets" && (
                <div className="flex flex-col gap-3">
                  {(result.atsParserXray?.bulletAudit?.length
                    ? result.atsParserXray.bulletAudit
                    : result.suggestions.slice(0, 3).map((s) => ({
                        originalBullet: s.issue,
                        impactScore: 48,
                        hasMetric: false,
                        issue: s.recommendation,
                      }))
                  ).map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white/4 border border-white/8 p-4 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-amber-300">
                          Impact Score: {item.impactScore}/100 &bull; {item.issue}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBullet(item.originalBullet);
                            setXyzOut(null);
                            setXyzMetric("");
                            setXyzAction("");
                          }}
                          className="feature-pill gap-1 cursor-pointer hover:border-indigo-400/50 hover:text-white"
                        >
                          <Wand2 size={11} className="text-indigo-300" /> Fix
                          with XYZ Coach
                        </button>
                      </div>
                      <p className="text-xs text-white/75">
                        &ldquo;{item.originalBullet}&rdquo;
                      </p>
                    </div>
                  ))}

                  {activeBullet && (
                    <div className="rounded-xl bg-indigo-500/10 border border-indigo-400/35 p-4 flex flex-col gap-3">
                      <p className="text-xs font-bold text-indigo-200">
                        Zero-Hallucination XYZ Bullet Coach
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2.5">
                        <input
                          value={xyzMetric}
                          onChange={(e) => setXyzMetric(e.target.value)}
                          placeholder="Verified metric [Y] (e.g. cut latency 40%)"
                          className="input-field text-xs"
                        />
                        <input
                          value={xyzAction}
                          onChange={(e) => setXyzAction(e.target.value)}
                          placeholder="How & scale [Z] (e.g. Redis cache for 50K users)"
                          className="input-field text-xs"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={runBulletCoach}
                        disabled={xyzLoading}
                        className="btn-primary py-2 rounded-lg text-xs font-semibold"
                      >
                        {xyzLoading
                          ? "Generating Honest XYZ Rewrite..."
                          : "Rewrite with My Real Metrics"}
                      </button>
                      {xyzOut && (
                        <div className="rounded-lg bg-black/25 border border-emerald-500/30 p-3 text-xs space-y-1">
                          <p className="font-bold text-emerald-300">
                            Impact {xyzOut.impactScore}/100: {xyzOut.xyzBullet}
                          </p>
                          <p className="text-white/55">{xyzOut.whyStronger}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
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
