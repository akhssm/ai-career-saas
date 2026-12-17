import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useAppData } from "../context/AppContext";
import {
  AiErrorBanner,
  AiPageHeader,
  MasterResumeButton,
} from "../components/AiHelpers";
import type {
  Education,
  Experience,
  Project,
  ResumeData,
  ResumeTemplate,
  TailorDiffItem,
  TailorDiffResult,
  XyzBulletCoachResult,
} from "../types";
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileEdit,
  FileText,
  GitCompare,
  Loader2,
  Plus,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash,
  Upload,
  Wand2,
} from "lucide-react";
import { generateResumePDF, getErrorMessage, toBase64 } from "../utils";
import axios from "axios";
import { server } from "../main";

const blankExp = (): Experience => ({
  title: "",
  company: "",
  location: "",
  startDate: "",
  endDate: "",
  bullets: [""],
});
const blankEdu = (): Education => ({
  degree: "",
  school: "",
  location: "",
  year: "",
  gpa: "",
});

const blankProj = (): Project => ({ name: "", description: "", link: "" });

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  textarea?: boolean;
}

const Field = ({
  label,
  value,
  onChange,
  placeholder,
  textarea,
}: FieldProps) => (
  <div className="flex flex-col gap-1.5">
    <label className="text-xs text-white/30 uppercase tracking-widest">
      {label}
    </label>
    {textarea ? (
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="input-field resize-y"
      />
    ) : (
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-field"
      />
    )}
  </div>
);

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div className="glass-card overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-white/2 transition-colors"
      >
        <span className="text-sm font-semibold text-white/80">{title}</span>
        {open ? (
          <ChevronUp size={16} className="text-white/30" />
        ) : (
          <ChevronDown size={16} className="text-white/30" />
        )}
      </button>
      {open && <div className="px-6 pb-6 flex flex-col gap-4">{children}</div>}
    </div>
  );
}

interface FixContextState {
  fixContext?: {
    pdfBase64: string;
    feedbackNotes: string;
    atsScore?: number;
  };
  resumeData?: ResumeData;
}

const BuildResumePage = () => {
  const { user, refreshUser } = useAppData();
  const location = useLocation();
  const navState = location.state as FixContextState | null;
  const fixState = navState?.fixContext;
  const loadedResume = navState?.resumeData;

  const [mode, setMode] = useState<"manual" | "improve">(
    fixState ? "improve" : "manual"
  );
  const [file, setFile] = useState<File | null>(null);
  const [savedPdfBase64, setSavedPdfBase64] = useState(
    fixState?.pdfBase64 || ""
  );
  const [feedbackNotes, setFeedbackNotes] = useState(
    fixState?.feedbackNotes || ""
  );
  const [result, setResult] = useState<ResumeData | null>(loadedResume || null);
  const [template, setTemplate] = useState<ResumeTemplate>("classic");
  const [paperView, setPaperView] = useState(true);
  const [density, setDensity] = useState<1 | 2 | 3>(2);
  const [skillsFirst, setSkillsFirst] = useState(false);
  const [showFoldOverlay, setShowFoldOverlay] = useState(false);
  const [previewMode, setPreviewMode] = useState<"visual" | "xray">("visual");
  const [shareUrl, setShareUrl] = useState("");
  const [sharing, setSharing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // XYZ Anti-Hallucination Bullet Coach state
  const [coachTarget, setCoachTarget] = useState<{
    expIdx: number;
    bulletIdx: number;
    original: string;
  } | null>(null);
  const [coachMetric, setCoachMetric] = useState("");
  const [coachAction, setCoachAction] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachResult, setCoachResult] = useState<XyzBulletCoachResult | null>(null);

  // JD Tailoring Diff Studio state
  const [tailorJd, setTailorJd] = useState("");
  const [tailorLoading, setTailorLoading] = useState(false);
  const [tailorResult, setTailorResult] = useState<TailorDiffResult | null>(null);
  const [acceptedDiffIds, setAcceptedDiffIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (fixState?.pdfBase64) {
      setMode("improve");
      setSavedPdfBase64(fixState.pdfBase64);
      setFeedbackNotes(fixState.feedbackNotes || "");
    }
  }, [fixState?.pdfBase64, fixState?.feedbackNotes]);

  useEffect(() => {
    if (loadedResume) {
      setResult(loadedResume);
    }
  }, [loadedResume]);

  function loadDemoStudioDraft() {
    setResult({
      name: user?.name || "Aarav Sharma",
      email: user?.email || "aarav@careerai.dev",
      phone: "+91 98765 43210",
      location: "Bengaluru, India",
      linkedin: "linkedin.com/in/aarav-sharma",
      summary:
        "Backend Engineer with 4+ years building high-throughput Node.js, TypeScript, and PostgreSQL microservices serving 1.2M+ active users with 99.98% SLA.",
      experience: [
        {
          title: "Senior Backend Engineer",
          company: "FinStack Payments",
          location: "Bengaluru",
          startDate: "Jan 2023",
          endDate: "Present",
          bullets: [
            "Reduced checkout API p95 latency from 420ms to 115ms across 35K daily orders by implementing Redis read-through caching and composite PostgreSQL indexes.",
            "Worked on automated webhook pipelines and container deployments for payment reconciliation.",
          ],
        },
        {
          title: "Software Engineer",
          company: "CloudPulse Tech",
          location: "Hyderabad",
          startDate: "Jul 2021",
          endDate: "Dec 2022",
          bullets: [
            "Engineered idempotent webhook retry consumers handling 50K events/hour during peak campaigns with zero duplicate charges.",
          ],
        },
      ],
      education: [
        {
          degree: "B.Tech in Computer Science",
          school: "NIT Surathkal",
          location: "Karnataka",
          year: "2021",
          gpa: "8.7/10",
        },
      ],
      skills: {
        technical: [
          "Node.js",
          "TypeScript",
          "PostgreSQL",
          "Redis",
          "Kafka",
          "Docker",
          "AWS",
        ],
        soft: ["System Design", "Incident Ownership", "Cross-Team Mentoring"],
      },
      projects: [
        {
          name: "Distributed Rate-Limiter SDK",
          description:
            "Open-source Redis + Lua token-bucket middleware sustaining 12K req/s per node with sub-2ms overhead.",
          link: "github.com/aarav/rate-limit-sdk",
        },
      ],
      certifications: ["AWS Certified Solutions Architect"],
    });
    setPaperView(true);
    setTailorResult(null);
    setCoachTarget(null);
  }

  async function runXyzCoach() {
    if (!coachTarget) return;
    if (!coachMetric.trim() || !coachAction.trim()) {
      toast.error("Answer both questions so AI stays 100% factual.");
      return;
    }
    setCoachLoading(true);
    setCoachResult(null);
    try {
      const { data } = await axios.post(
        `${server}/api/ai/xyz-bullet`,
        {
          originalBullet: coachTarget.original,
          metricOutcome: coachMetric.trim(),
          engineeringAction: coachAction.trim(),
          targetRole: user?.targetRole || "",
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setCoachResult(data);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to run XYZ coach"));
    } finally {
      setCoachLoading(false);
    }
  }

  function applyXyzToBullet() {
    if (!result || !coachTarget || !coachResult?.xyzBullet) return;
    setResult({
      ...result,
      experience: result.experience.map((exp, ei) =>
        ei === coachTarget.expIdx
          ? {
              ...exp,
              bullets: exp.bullets.map((b, bi) =>
                bi === coachTarget.bulletIdx ? coachResult.xyzBullet : b
              ),
            }
          : exp
      ),
    });
    toast.success("Verified XYZ bullet applied!");
    setCoachTarget(null);
    setCoachResult(null);
    setCoachMetric("");
    setCoachAction("");
  }

  async function runTailorDiff() {
    if (!result || !tailorJd.trim()) {
      toast.error("Paste a Job Description first.");
      return;
    }
    setTailorLoading(true);
    setTailorResult(null);
    try {
      const { data } = await axios.post(
        `${server}/api/ai/tailor-diff`,
        {
          resumeData: result,
          jobDescription: tailorJd.trim(),
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setTailorResult(data);
      const initialMap: Record<string, boolean> = {};
      (data?.diffs || []).forEach((d: TailorDiffItem) => {
        initialMap[d.id] = true;
      });
      setAcceptedDiffIds(initialMap);
      refreshUser();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to generate tailoring diffs"));
    } finally {
      setTailorLoading(false);
    }
  }

  function applyAcceptedDiffs() {
    if (!result || !tailorResult) return;
    const next: ResumeData = {
      ...result,
      experience: result.experience.map((e) => ({
        ...e,
        bullets: [...e.bullets],
      })),
      skills: {
        technical: [...(result.skills?.technical || [])],
        soft: [...(result.skills?.soft || [])],
      },
    };

    let appliedCount = 0;
    tailorResult.diffs.forEach((d) => {
      if (!acceptedDiffIds[d.id]) return;
      appliedCount += 1;
      if (d.targetType === "summary") {
        next.summary = d.after;
      } else if (
        d.targetType === "bullet" &&
        d.expIndex >= 0 &&
        next.experience[d.expIndex] &&
        d.bulletIndex >= 0
      ) {
        next.experience[d.expIndex].bullets[d.bulletIndex] = d.after;
      } else if (d.targetType === "skills") {
        next.skills.technical = d.after
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }
    });

    setResult(next);
    toast.success(`Applied ${appliedCount} accepted tailoring diff(s)!`);

    // Log DPO accept/reject preference pairs silently for closed-loop ML evals
    const pairs = tailorResult.diffs.map((d) => ({
      sectionLabel: d.sectionLabel,
      beforeText: d.before,
      afterText: d.after,
      accepted: Boolean(acceptedDiffIds[d.id]),
    }));
    if (pairs.length > 0) {
      axios
        .post(
          `${server}/api/ai/preference-feedback`,
          { pairs, jobDescriptionSnippet: tailorJd.slice(0, 350) },
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        )
        .catch(() => {});
    }
  }

  function computeFillPercent(data: ResumeData, dens: 1 | 2 | 3): number {
    const bulletChars = (data.experience || []).reduce(
      (sum, e) => sum + (e.bullets || []).join("").length + 80,
      0
    );
    const totalWeight =
      (data.summary?.length || 0) +
      bulletChars +
      (data.education?.length || 0) * 90 +
      (data.projects?.length || 0) * 140 +
      (data.skills?.technical?.length || 0) * 16;
    const capacity = dens === 1 ? 3600 : dens === 2 ? 2950 : 2350;
    return Math.round((totalWeight / capacity) * 100);
  }

  const [basics, setBasics] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
  });

  const [summary, setSummary] = useState("");
  const [experience, setExp] = useState<Experience[]>([blankExp()]);
  const [education, setEdu] = useState<Education[]>([blankEdu()]);
  const [techSkills, setTech] = useState("");
  const [softSkills, setSoft] = useState("");
  const [projects, setProjects] = useState<Project[]>([blankProj()]);
  const [certs, setCerts] = useState("");

  function updateExp<K extends keyof Experience>(
    i: number,
    key: K,
    val: Experience[K]
  ) {
    setExp((p) => p.map((e, idx) => (idx === i ? { ...e, [key]: val } : e)));
  }

  function updateButtet(ei: number, bi: number, val: string) {
    setExp((p) =>
      p.map((e, i) =>
        i === ei
          ? { ...e, bullets: e.bullets.map((b, j) => (j === bi ? val : b)) }
          : e
      )
    );
  }

  function handleFileChange(f: File) {
    if (f.type !== "application/pdf")
      return setError("Please upload a pdf file.");
    if (f.size > 5 * 1024 * 1024)
      return setError("File size should be less than 5MB.");

    setError("");
    setFile(f);
    setSavedPdfBase64("");
  }

  async function handleShare() {
    if (!result) return;
    setSharing(true);
    try {
      const { data } = await axios.post(
        `${server}/api/share`,
        { resumeData: result, template },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      const url = `${window.location.origin}/r/${data.shareId}`;
      setShareUrl(url);
      navigator.clipboard?.writeText(url).catch(() => {});
      toast.success("Public resume link copied!");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not create share link"));
    } finally {
      setSharing(false);
    }
  }

  async function handleSubmit() {
    setError("");
    setResult(null);
    setShareUrl("");
    if (mode === "improve" && !file && !savedPdfBase64) {
      return setError("Please upload your resume pdf.");
    }

    if (mode === "manual" && !basics.name.trim()) {
      return setError("Please Enter your name");
    }
    setLoading(true);
    try {
      const payload: {
        mode: "manual" | "improve";
        formData?: Record<string, unknown>;
        pdfBase64?: string;
        feedbackNotes?: string;
      } = { mode };
      if (mode === "manual") {
        payload.formData = {
          ...basics,
          summary,
          experience,
          education,
          skills: {
            technical: techSkills
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
            soft: softSkills
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          },
          projects,
          certifications: certs
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        };
      } else {
        payload.pdfBase64 = savedPdfBase64 || (await toBase64(file!));
        if (feedbackNotes.trim()) {
          payload.feedbackNotes = feedbackNotes.trim();
        }
      }

      const { data } = await axios.post(
        `${server}/api/ai/resume-build`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      setResult(data);
      refreshUser();
    } catch (error: unknown) {
      setError(getErrorMessage(error, "Failed to build resume"));
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div
        className={`${
          result ? "max-w-7xl" : "max-w-3xl"
        } mx-auto flex flex-col gap-6 transition-all duration-300`}
      >
        <div className="flex items-start justify-between flex-wrap gap-3">
          <AiPageHeader
            icon={FileEdit}
            iconColor="text-pink-400"
            title="AI Resume Studio 2.0"
            subtitle="Split-screen live A4 editor, Zero-Hallucination XYZ Bullet Coach, JD Diff Tailoring, and ATS X-Ray preview."
          />
          {!result ? (
            <button
              type="button"
              onClick={loadDemoStudioDraft}
              className="feature-pill gap-1.5 px-3.5 py-2 cursor-pointer hover:border-indigo-400/50 hover:text-white"
            >
              <Sparkles size={12} className="text-emerald-400" /> Open Interactive
              Studio Demo
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setTailorResult(null);
                setCoachTarget(null);
              }}
              className="feature-pill gap-1.5 px-3.5 py-2 cursor-pointer hover:border-white/25 hover:text-white"
            >
              <RotateCcw size={12} /> New / Upload Different Resume
            </button>
          )}
        </div>

        {!result && (
          <>
            <div className="glass-card p-1.5 flex gap-1.5">
              {(["manual", "improve"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setMode(m);
                    setResult(null);
                    setError("");
                  }}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 capitalize ${
                    mode === m ? "btn-primary" : "text-white/40 hover:text-white/70"
                  }`}
                >
                  {m === "manual"
                    ? "Build from Scratch"
                    : "Improve Existing Resume"}
                </button>
              ))}
            </div>

        {mode === "manual" && (
          <>
            <Section title="Personal Details">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Full Name"
                  value={basics.name}
                  onChange={(v: string) =>
                    setBasics((p) => ({ ...p, name: v }))
                  }
                  placeholder="John Doe"
                />
                <Field
                  label="Email"
                  value={basics.email}
                  onChange={(v: string) =>
                    setBasics((p) => ({ ...p, email: v }))
                  }
                  placeholder="John@Doe.com"
                />
                <Field
                  label="Phone"
                  value={basics.phone}
                  onChange={(v: string) =>
                    setBasics((p) => ({ ...p, phone: v }))
                  }
                  placeholder="+91 1234567890"
                />
                <Field
                  label="Location"
                  value={basics.location}
                  onChange={(v: string) =>
                    setBasics((p) => ({ ...p, location: v }))
                  }
                  placeholder="Ranchi, 812345"
                />
                <Field
                  label="Linkedin Url"
                  value={basics.linkedin}
                  onChange={(v: string) =>
                    setBasics((p) => ({ ...p, linkedin: v }))
                  }
                  placeholder="linkedin.com/in/msd"
                />
                <Field
                  label="Professinal Summary (AI will enhance it)"
                  value={summary}
                  onChange={setSummary}
                  placeholder="Brief summary of your experience and goals..."
                  textarea
                />
              </div>
            </Section>

            <Section title="Work Experience">
              {experience.map((exp, ei) => (
                <div
                  key={ei}
                  className="flex flex-col gap-3 p-4 bg-white/3 rounded-xl border border-white/6"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-white/30 uppercase tracking-widest">
                      Position {ei + 1}
                    </span>
                    {experience.length > 1 && (
                      <button
                        onClick={() =>
                          setExp((p) => p.filter((_, i) => i !== ei))
                        }
                        className="text-red-400/60 hover:text-red-400 transition-colors"
                      >
                        <Trash size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field
                      label="Job Title"
                      value={exp.title}
                      onChange={(v: string) => updateExp(ei, "title", v)}
                      placeholder="Software Engineer"
                    />
                    <Field
                      label="Company"
                      value={exp.company}
                      onChange={(v: string) => updateExp(ei, "company", v)}
                      placeholder="Google"
                    />
                    <Field
                      label="Location"
                      value={exp.location}
                      onChange={(v: string) => updateExp(ei, "location", v)}
                      placeholder="Ranchi, jharkhand"
                    />
                    <Field
                      label="Start Date"
                      value={exp.startDate}
                      onChange={(v: string) => updateExp(ei, "startDate", v)}
                      placeholder="April 2026"
                    />
                    <Field
                      label="End Date"
                      value={exp.endDate}
                      onChange={(v: string) => updateExp(ei, "endDate", v)}
                      placeholder="April 2026"
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <label className="text-xs text-white/30 uppercase tracking-widest">
                      Key Achivements / Responsiblities
                    </label>
                    {exp.bullets.map((b, bi) => (
                      <div key={bi} className="flex gap-2">
                        <input
                          value={b}
                          onChange={(e) => updateButtet(ei, bi, e.target.value)}
                          placeholder={`Bullet ${
                            bi + 1
                          } - start with an action verb`}
                          className="input-field flex-1"
                        />
                        {exp.bullets.length > 1 && (
                          <button
                            onClick={() =>
                              updateExp(
                                ei,
                                "bullets",
                                exp.bullets.filter((_, j) => j !== bi)
                              )
                            }
                            className="text-red-400/50 hover:text-red-400 transition-colors"
                          >
                            <Trash size={13} />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      onClick={() =>
                        updateExp(ei, "bullets", [...exp.bullets, ""])
                      }
                      className="feature-pill self-start gap-1.5 cursor-pointer hover:border-white/15 transition-colors"
                    >
                      <Plus size={10} /> Add Bullet
                    </button>
                  </div>
                </div>
              ))}

              <button
                onClick={() => setExp((p) => [...p, blankExp()])}
                className="feature-pill self-start gap-1.5 cursor-pointer hover:border-white/15 transition-colors"
              >
                <Plus size={10} /> Add Experience
              </button>
            </Section>

            <Section title="Education">
              {education.map((edu, ei) => (
                <div
                  key={ei}
                  className="flex flex-col gap-3 p-4 bg-white/3 rounded-xl border border-white/6"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-white/30 uppercase tracking-widest">
                      Education {ei + 1}
                    </span>
                    {education.length > 1 && (
                      <button
                        onClick={() =>
                          setEdu((p) => p.filter((_, i) => i !== ei))
                        }
                        className="text-red-400/60 hover:text-red-400 transition-colors"
                      >
                        <Trash size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field
                      label="Degree"
                      value={edu.degree}
                      onChange={(v: string) =>
                        setEdu((p) =>
                          p.map((e, i) => (i === ei ? { ...e, degree: v } : e))
                        )
                      }
                      placeholder="B.Tech CS"
                    />
                    <Field
                      label="School"
                      value={edu.school}
                      onChange={(v: string) =>
                        setEdu((p) =>
                          p.map((e, i) => (i === ei ? { ...e, school: v } : e))
                        )
                      }
                      placeholder="IIT Bombay"
                    />
                    <Field
                      label="Location"
                      value={edu.location}
                      onChange={(v: string) =>
                        setEdu((p) =>
                          p.map((e, i) =>
                            i === ei ? { ...e, location: v } : e
                          )
                        )
                      }
                      placeholder="Mumbai, India"
                    />
                    <Field
                      label="Year"
                      value={edu.year}
                      onChange={(v: string) =>
                        setEdu((p) =>
                          p.map((e, i) => (i === ei ? { ...e, year: v } : e))
                        )
                      }
                      placeholder="2026"
                    />

                    <Field
                      label="GPA (optional)"
                      value={edu.gpa}
                      onChange={(v: string) =>
                        setEdu((p) =>
                          p.map((e, i) => (i === ei ? { ...e, gpa: v } : e))
                        )
                      }
                      placeholder="8.5/10"
                    />
                  </div>
                </div>
              ))}

              <button
                onClick={() => setEdu((p) => [...p, blankEdu()])}
                className="feature-pill self-start gap-1.5 cursor-pointer hover:border-white/15 transition-colors"
              >
                <Plus size={10} /> Add Education
              </button>
            </Section>

            <Section title="skills">
              <Field
                label="Technical Skills (camma separated)"
                value={techSkills}
                onChange={setTech}
                placeholder="React, Node.js ...."
              />
              <Field
                label="Soft Skills (camma separated)"
                value={softSkills}
                onChange={setSoft}
                placeholder="Leadership, problem solving ...."
              />
            </Section>

            <Section title="Projects (Optional)">
              {projects.map((proj, pi) => (
                <div
                  key={pi}
                  className="flex flex-col gap-3 p-4 bg-white/3 rounded-xl border border-white/6"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-white/30 uppercase tracking-widest">
                      Project {pi + 1}
                    </span>
                    {projects.length > 1 && (
                      <button
                        onClick={() =>
                          setProjects((p) => p.filter((_, i) => i !== pi))
                        }
                        className="text-red-400/60 hover:text-red-400 transition-colors"
                      >
                        <Trash size={14} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Field
                      label="Project Name"
                      value={proj.name}
                      onChange={(v: string) =>
                        setProjects((p) =>
                          p.map((e, i) => (i === pi ? { ...e, name: v } : e))
                        )
                      }
                      placeholder="Ai saas app"
                    />
                    <Field
                      label="Description"
                      value={proj.description}
                      onChange={(v: string) =>
                        setProjects((p) =>
                          p.map((e, i) =>
                            i === pi ? { ...e, description: v } : e
                          )
                        )
                      }
                      placeholder="Built with react and node.js..."
                      textarea
                    />
                    <Field
                      label="Link (optional)"
                      value={proj.link}
                      onChange={(v: string) =>
                        setProjects((p) =>
                          p.map((e, i) => (i === pi ? { ...e, link: v } : e))
                        )
                      }
                      placeholder="github.com/pkc/project"
                    />
                  </div>
                </div>
              ))}

              <button
                onClick={() => setProjects((p) => [...p, blankProj()])}
                className="feature-pill self-start gap-1.5 cursor-pointer hover:border-white/15 transition-colors"
              >
                <Plus size={10} /> Add Project
              </button>
            </Section>

            <Section title="Certifications (Optional)">
              <Field label="Certifications (comma seperated)" value={certs} onChange={setCerts} placeholder="AWS Developer, Google Analytics...."/>
            </Section>
          </>
        )}

        {mode === "improve" && (
          <>
            {feedbackNotes && (
              <div className="glass-card p-4 border-indigo-500/30 flex items-start gap-3">
                <Sparkles size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                <div className="text-xs text-white/75 flex-1">
                  <p className="font-semibold text-white">
                    ATS & Keyword Optimization Loaded from Analyse
                  </p>
                  <p className="text-white/45 mt-1 whitespace-pre-line">
                    {feedbackNotes}
                  </p>
                </div>
              </div>
            )}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files[0];
                if (f) handleFileChange(f);
              }}
              onClick={() => fileRef.current?.click()}
              className="glass-card border-dashed border-white/15 flex flex-col items-center justify-center gap-3 py-10 cursor-pointer hover:border-indigo-500/40 hover:bg-white/2 transition-all duration-300 group"
            >
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border-dashed border-indigo-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                {file ? (
                  <FileText size={22} className="text-emerald-400" />
                ) : (
                  <Upload size={32} className="text-indigo-400" />
                )}
              </div>
              <div className="text-center">
                <p className="font-semibold text-white/80">
                  {file
                    ? file.name
                    : savedPdfBase64
                    ? `Using Master Resume: ${
                        user?.defaultResumeName || "PDF"
                      }`
                    : "Drop your resume here"}
                </p>
                <p className="text-white/35 text-sm mt-0.5">
                  or click to browse • PDF only • max 5MB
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
          </>
        )}

        <AiErrorBanner error={error} />

        {!result && !loading && (
          <button
            onClick={handleSubmit}
            className="btn-primary py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
          >
            <FileText size={16} />{" "}
            {mode === "manual" ? "Build my Resume" : "Improve My Resume"}
          </button>
        )}
          </>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 size={36} className="text-indigo-400 animate-spin" />
            <p className="text-white/40 text-sm">
              Building your ATS optimized resume...
            </p>
          </div>
        )}

        {result && !loading && (() => {
          const fillPct = computeFillPercent(result, density);
          const isOverflow = fillPct > 100;
          const densityLabel =
            density === 1 ? "Compact" : density === 2 ? "Balanced" : "Airy";
          const paperPadding =
            density === 1 ? "p-5 text-xs gap-3.5" : density === 2 ? "p-7 text-sm gap-4" : "p-9 text-sm gap-5";
          const summaryWords = (result.summary || "").trim().split(/\s+/).filter(Boolean).length;

          const expSection = result.experience?.length > 0 && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-2.5">
                Experience
              </p>
              {result.experience.map((e, i) => (
                <div className="mb-3.5" key={i}>
                  <div className="flex justify-between flex-wrap gap-1">
                    <span className="font-semibold text-white/85">
                      {e.title} &bull; {e.company}
                    </span>
                    <span className="text-white/35 text-xs">
                      {e.startDate} &ndash; {e.endDate}
                    </span>
                  </div>
                  <ul className="mt-1 flex flex-col gap-1 pl-3">
                    {e.bullets.filter(Boolean).map((b, j) => (
                      <li
                        key={j}
                        className="text-white/55 text-xs before:content-['•'] before:mr-2 before:text-white/30"
                      >
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          );

          const skillsSection = (result.skills?.technical?.length > 0 ||
            result.skills?.soft?.length > 0) && (
            <div>
              <p className="text-xs text-white/30 uppercase tracking-widest mb-2">
                Skills
              </p>
              {result.skills.technical?.length > 0 && (
                <p className="text-white/55 text-xs mb-1">
                  <span className="text-white/40 font-semibold">
                    Technical:{" "}
                  </span>
                  {result.skills.technical.join(", ")}
                </p>
              )}
              {result.skills.soft?.length > 0 && (
                <p className="text-white/55 text-xs mb-1">
                  <span className="text-white/40 font-semibold">Soft: </span>
                  {result.skills.soft.join(", ")}
                </p>
              )}
            </div>
          );

          const xrayText = [
            `FULL_NAME      : ${result.name || "Missing"}`,
            `EMAIL          : ${result.email || "Missing"}`,
            `PHONE          : ${result.phone || "Missing"}`,
            `LOCATION       : ${result.location || "Missing"}`,
            "",
            "SECTION :: SUMMARY",
            result.summary || "(empty)",
            "",
            "SECTION :: EXPERIENCE",
            ...(result.experience || []).flatMap((e, idx) => [
              `[${idx}] ${e.title} | ${e.company} | ${e.startDate} - ${e.endDate}`,
              ...e.bullets.filter(Boolean).map((b) => `  * ${b}`),
            ]),
            "",
            `SECTION :: SKILLS (${(result.skills?.technical || []).length})`,
            (result.skills?.technical || []).join(" | "),
          ].join("\n");

          return (
            <div className="flex flex-col gap-5">
              {/* Studio Controls Bar */}
              <div className="glass-card p-3.5 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: "classic", label: "Classic ATS" },
                        { id: "modern", label: "Modern Tech" },
                        { id: "executive", label: "Executive" },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTemplate(t.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          template === t.id
                            ? "btn-primary"
                            : "bg-white/5 text-white/55 hover:text-white"
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="h-4 w-px bg-white/10 hidden sm:block" />

                  <div className="flex items-center gap-2 text-xs">
                    <SlidersHorizontal size={13} className="text-indigo-400" />
                    <span className="text-white/50">Density:</span>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      value={density}
                      onChange={(e) =>
                        setDensity(Number(e.target.value) as 1 | 2 | 3)
                      }
                      className="w-20 accent-indigo-500 cursor-pointer"
                    />
                    <span className="font-semibold text-white/85 w-16">
                      {densityLabel}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSkillsFirst((v) => !v)}
                    className="feature-pill gap-1.5 cursor-pointer hover:border-white/25 hover:text-white"
                  >
                    <ArrowUpDown size={12} className="text-indigo-300" />
                    {skillsFirst ? "Skills Above Exp" : "Exp Above Skills"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFoldOverlay((v) => !v)}
                    className={`feature-pill gap-1.5 cursor-pointer ${
                      showFoldOverlay
                        ? "border-emerald-400/50 text-emerald-300"
                        : "hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <Eye size={12} />
                    6s Fold {showFoldOverlay ? "ON" : "OFF"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewMode((m) => (m === "visual" ? "xray" : "visual"))
                    }
                    className={`feature-pill gap-1.5 cursor-pointer ${
                      previewMode === "xray"
                        ? "border-amber-400/50 text-amber-300"
                        : "hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {previewMode === "xray" ? "Visual Canvas" : "ATS X-Ray Mode"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperView((v) => !v)}
                    className={`feature-pill gap-1.5 cursor-pointer ${
                      paperView
                        ? "border-emerald-400/50 text-emerald-300"
                        : "hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <FileText size={12} />
                    {paperView ? "Paper View" : "Dark View"}
                  </button>
                  <span
                    className={`feature-pill font-semibold ${
                      isOverflow
                        ? "border-red-500/40 text-red-300"
                        : "border-emerald-500/35 text-emerald-300"
                    }`}
                  >
                    {isOverflow
                      ? `Page-2 Spill (${fillPct}%)`
                      : `Fits 1 Page (${fillPct}%)`}
                  </span>
                </div>
              </div>

              {/* 50 / 50 Split-Screen Studio */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Live Section Editor + XYZ Bullet Coach + JD Diff */}
                <div className="lg:col-span-6 flex flex-col gap-4">
                  <div className="glass-card p-5 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-indigo-300 uppercase tracking-widest font-semibold">
                        Live Section Editor &bull; Instant Sync
                      </p>
                      <span
                        className={`text-xs font-semibold ${
                          summaryWords > 55
                            ? "text-amber-300"
                            : "text-emerald-300"
                        }`}
                      >
                        Summary: {summaryWords} words
                      </span>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <input
                        value={result.name}
                        onChange={(e) =>
                          setResult({ ...result, name: e.target.value })
                        }
                        placeholder="Full Name"
                        className="input-field"
                      />
                      <input
                        value={result.email}
                        onChange={(e) =>
                          setResult({ ...result, email: e.target.value })
                        }
                        placeholder="Email"
                        className="input-field"
                      />
                      <input
                        value={result.phone}
                        onChange={(e) =>
                          setResult({ ...result, phone: e.target.value })
                        }
                        placeholder="Phone"
                        className="input-field"
                      />
                      <input
                        value={result.location}
                        onChange={(e) =>
                          setResult({ ...result, location: e.target.value })
                        }
                        placeholder="Location"
                        className="input-field"
                      />
                    </div>

                    <textarea
                      value={result.summary}
                      onChange={(e) =>
                        setResult({ ...result, summary: e.target.value })
                      }
                      rows={3}
                      placeholder="Professional summary"
                      className="input-field resize-y text-xs"
                    />

                    {/* Experience Bullets + Per-Bullet XYZ Coach */}
                    <div className="flex flex-col gap-3">
                      <p className="text-xs text-white/45 uppercase tracking-wider">
                        Experience &amp; Anti-Hallucination XYZ Bullet Coach
                      </p>
                      {result.experience?.map((exp, idx) => (
                        <div
                          key={idx}
                          className="bg-white/4 border border-white/8 rounded-xl p-4 flex flex-col gap-2.5"
                        >
                          <div className="grid sm:grid-cols-2 gap-2">
                            <input
                              value={exp.title}
                              onChange={(e) =>
                                setResult({
                                  ...result,
                                  experience: result.experience.map((item, i) =>
                                    i === idx
                                      ? { ...item, title: e.target.value }
                                      : item
                                  ),
                                })
                              }
                              placeholder="Job title"
                              className="input-field text-xs"
                            />
                            <input
                              value={exp.company}
                              onChange={(e) =>
                                setResult({
                                  ...result,
                                  experience: result.experience.map((item, i) =>
                                    i === idx
                                      ? { ...item, company: e.target.value }
                                      : item
                                  ),
                                })
                              }
                              placeholder="Company"
                              className="input-field text-xs"
                            />
                          </div>

                          {exp.bullets.map((bullet, bIdx) => {
                            const hasNumber = /\d/.test(bullet);
                            const isCoachingThis =
                              coachTarget?.expIdx === idx &&
                              coachTarget?.bulletIdx === bIdx;
                            return (
                              <div key={bIdx} className="flex flex-col gap-1.5">
                                <div className="flex items-start gap-2">
                                  <textarea
                                    value={bullet}
                                    onChange={(e) =>
                                      setResult({
                                        ...result,
                                        experience: result.experience.map(
                                          (item, i) =>
                                            i === idx
                                              ? {
                                                  ...item,
                                                  bullets: item.bullets.map(
                                                    (b, bi) =>
                                                      bi === bIdx
                                                        ? e.target.value
                                                        : b
                                                  ),
                                                }
                                              : item
                                        ),
                                      })
                                    }
                                    rows={2}
                                    className="input-field resize-y text-xs flex-1"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCoachTarget({
                                        expIdx: idx,
                                        bulletIdx: bIdx,
                                        original: bullet,
                                      });
                                      setCoachResult(null);
                                      setCoachMetric("");
                                      setCoachAction("");
                                    }}
                                    title="Coach into quantified XYZ bullet without fake stats"
                                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border shrink-0 cursor-pointer transition-colors ${
                                      isCoachingThis
                                        ? "btn-primary"
                                        : hasNumber
                                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20"
                                        : "bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25"
                                    }`}
                                  >
                                    <Wand2 size={11} className="inline mr-1" />
                                    {hasNumber ? "XYZ Polish" : "Add Metric"}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {/* Inline XYZ Coach Drawer */}
                    {coachTarget && (
                      <div className="rounded-xl bg-indigo-500/10 border border-indigo-400/35 p-4 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-indigo-200 flex items-center gap-1.5">
                            <Sparkles size={13} className="text-emerald-400" />
                            Zero-Hallucination XYZ Bullet Coach
                          </p>
                          <button
                            type="button"
                            onClick={() => setCoachTarget(null)}
                            className="text-xs text-white/45 hover:text-white cursor-pointer"
                          >
                            Close
                          </button>
                        </div>
                        <p className="text-xs text-white/60 italic">
                          &ldquo;{coachTarget.original}&rdquo;
                        </p>
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          <input
                            value={coachMetric}
                            onChange={(e) => setCoachMetric(e.target.value)}
                            placeholder="1. Exact outcome/metric [Y]? (e.g. 420ms to 115ms)"
                            className="input-field text-xs"
                          />
                          <input
                            value={coachAction}
                            onChange={(e) => setCoachAction(e.target.value)}
                            placeholder="2. How/scale [Z]? (e.g. Redis cache for 35K orders)"
                            className="input-field text-xs"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={runXyzCoach}
                          disabled={coachLoading}
                          className="btn-primary py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          {coachLoading ? (
                            <>
                              <Loader2 size={13} className="animate-spin" />{" "}
                              Drafting Honest XYZ Bullet...
                            </>
                          ) : (
                            "Generate Verified XYZ Bullet"
                          )}
                        </button>

                        {coachResult && (
                          <div className="rounded-xl bg-white/5 border border-emerald-500/30 p-3 flex flex-col gap-2">
                            <div className="flex items-center justify-between text-xs">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-emerald-300">
                                  Impact Score:{" "}
                                  {coachResult.mlBulletScore?.impactScore ??
                                    coachResult.impactScore}
                                  /100
                                </span>
                                {coachResult.mlBulletScore?.tier && (
                                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 text-[10px] font-semibold">
                                    ML Classifier: {coachResult.mlBulletScore.tier}
                                  </span>
                                )}
                                {coachResult.groundingAudit && (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                      coachResult.groundingAudit.is_grounded
                                        ? "bg-emerald-500/20 text-emerald-200"
                                        : "bg-red-500/20 text-red-200"
                                    }`}
                                  >
                                    {coachResult.groundingAudit.is_grounded
                                      ? "Metrics Verified Grounded"
                                      : "Ungrounded Number Detected"}
                                  </span>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={applyXyzToBullet}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-semibold hover:bg-emerald-500/30 cursor-pointer"
                              >
                                <Check size={11} className="inline mr-1" /> Apply
                                to Resume
                              </button>
                            </div>
                            <p className="text-xs text-white/90 font-medium">
                              {coachResult.xyzBullet}
                            </p>
                            <p className="text-[11px] text-white/50">
                              {coachResult.whyStronger}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <input
                      value={(result.skills?.technical || []).join(", ")}
                      onChange={(e) =>
                        setResult({
                          ...result,
                          skills: {
                            ...result.skills,
                            technical: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        })
                      }
                      placeholder="Technical skills (comma-separated)"
                      className="input-field text-xs"
                    />
                  </div>

                  {/* JD Tailoring Diff Studio */}
                  <div className="glass-card p-5 flex flex-col gap-3 border-indigo-500/20">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                        <GitCompare size={13} /> Granular JD Tailoring Diff
                      </p>
                      <span className="text-[11px] text-white/40">
                        Accept or reject individual edits safely
                      </span>
                    </div>
                    <textarea
                      value={tailorJd}
                      onChange={(e) => setTailorJd(e.target.value)}
                      rows={3}
                      placeholder="Paste a target Job Description here to preview bullet-by-bullet red/green tailoring diffs..."
                      className="input-field resize-y text-xs"
                    />
                    <button
                      type="button"
                      onClick={runTailorDiff}
                      disabled={tailorLoading}
                      className="btn-primary py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2"
                    >
                      {tailorLoading ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />{" "}
                          Generating Diffs...
                        </>
                      ) : (
                        <>
                          <GitCompare size={14} /> Generate Truthful JD Diffs
                        </>
                      )}
                    </button>

                    {tailorResult && (
                      <div className="flex flex-col gap-3 pt-1">
                        <div className="flex items-center justify-between text-xs bg-white/4 border border-white/8 rounded-xl px-3 py-2">
                          <span className="text-white/65">
                            Projected Match:{" "}
                            <strong className="text-amber-300">
                              {tailorResult.estimatedMatchBefore}%
                            </strong>{" "}
                            &rarr;{" "}
                            <strong className="text-emerald-300">
                              {tailorResult.estimatedMatchAfter}%
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={applyAcceptedDiffs}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-semibold cursor-pointer hover:bg-emerald-500/30"
                          >
                            Apply Accepted Diffs
                          </button>
                        </div>

                        {tailorResult.diffs?.map((d) => {
                          const accepted = Boolean(acceptedDiffIds[d.id]);
                          return (
                            <div
                              key={d.id}
                              className="rounded-xl bg-white/4 border border-white/8 p-3 flex flex-col gap-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-white/85">
                                  {d.sectionLabel}{" "}
                                  <span className="text-emerald-300">
                                    (+{d.matchGain}%)
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setAcceptedDiffIds((prev) => ({
                                      ...prev,
                                      [d.id]: !prev[d.id],
                                    }))
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                    accepted
                                      ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
                                      : "bg-white/5 border-white/10 text-white/45"
                                  }`}
                                >
                                  {accepted ? "Accepted" : "Rejected"}
                                </button>
                              </div>
                              <div className="bg-red-500/10 text-red-300/90 line-through px-2.5 py-1.5 rounded-lg">
                                - {d.before}
                              </div>
                              <div className="bg-emerald-500/10 text-emerald-300 px-2.5 py-1.5 rounded-lg">
                                + {d.after}
                              </div>
                              <p className="text-[11px] text-white/45">
                                {d.reason}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Sticky Live A4 Canvas / X-Ray + Export */}
                <div className="lg:col-span-6 lg:sticky lg:top-20 flex flex-col gap-4">
                  {previewMode === "xray" ? (
                    <div className="glass-card p-6 flex flex-col gap-3 border-amber-400/30">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
                          Workday / Greenhouse Linear Parser X-Ray
                        </p>
                        <span className="text-xs text-emerald-300 font-semibold">
                          Single-Column Verified
                        </span>
                      </div>
                      <pre className="bg-black/40 border border-white/10 rounded-xl p-4 text-xs text-emerald-200/90 font-mono whitespace-pre-wrap leading-relaxed max-h-[560px] overflow-y-auto">
                        {xrayText}
                      </pre>
                    </div>
                  ) : (
                    <div
                      className={`${
                        paperView ? "paper-resume" : "glass-card"
                      } ${paperPadding} flex flex-col relative overflow-hidden ${
                        template === "executive" ? "font-serif" : "font-mono"
                      }`}
                    >
                      {showFoldOverlay && (
                        <div className="mb-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-between text-xs">
                          <span className="font-bold text-emerald-400">
                            6-SECOND RECRUITER TOP-FOLD ZONE
                          </span>
                          <span className="text-emerald-300/90">
                            Name + Headline + Summary visible immediately
                          </span>
                        </div>
                      )}

                      <div
                        className={`border-b border-white/8 pb-4 ${
                          template === "modern"
                            ? `${
                                paperView ? "bg-slate-900" : "bg-slate-900/70"
                              } -mx-7 -mt-7 mb-2 p-7 rounded-t-2xl border-emerald-400/20`
                            : template === "executive"
                            ? "text-center border-white/20"
                            : ""
                        } ${
                          showFoldOverlay
                            ? "ring-2 ring-emerald-500/50 rounded-xl p-3 bg-emerald-500/5"
                            : ""
                        }`}
                      >
                        <h2
                          className={`text-xl font-bold ${
                            template === "modern" && paperView
                              ? "!text-white"
                              : "text-white"
                          }`}
                        >
                          {result.name}
                        </h2>
                        <div
                          className={`flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs ${
                            template === "modern"
                              ? "!text-emerald-300"
                              : "text-white/40"
                          } ${template === "executive" ? "justify-center" : ""}`}
                        >
                          {[
                            result.email,
                            result.phone,
                            result.location,
                            result.linkedin,
                          ]
                            .filter(Boolean)
                            .map((v, i) => (
                              <span key={i}>{v}</span>
                            ))}
                        </div>
                      </div>

                      {result.summary && (
                        <div
                          className={
                            showFoldOverlay
                              ? "ring-2 ring-emerald-500/40 rounded-xl p-2.5 bg-emerald-500/5"
                              : ""
                          }
                        >
                          <p className="text-xs text-white/30 uppercase tracking-widest mb-1.5">
                            Summary
                          </p>
                          <p className="text-white/60 text-xs leading-relaxed">
                            {result.summary}
                          </p>
                        </div>
                      )}

                      {skillsFirst ? (
                        <>
                          {skillsSection}
                          {expSection}
                        </>
                      ) : (
                        <>
                          {expSection}
                          {skillsSection}
                        </>
                      )}

                      {result.education?.length > 0 && (
                        <div>
                          <p className="text-xs text-white/30 uppercase tracking-widest mb-2">
                            Education
                          </p>
                          {result.education.map((e, i) => (
                            <div
                              key={i}
                              className="flex justify-between flex-wrap gap-1 mb-1.5 text-xs"
                            >
                              <span className="text-white/75 font-medium">
                                {e.degree} &bull; {e.school}
                              </span>
                              <span className="text-white/35">
                                {e.year} {e.gpa ? ` • GPA ${e.gpa}` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {result.projects?.length > 0 && (
                        <div>
                          <p className="text-xs text-white/30 uppercase tracking-widest mb-2">
                            Projects
                          </p>
                          {result.projects.map((p, i) => (
                            <div key={i} className="mb-2 text-xs">
                              <p className="text-white/75 font-semibold">
                                {p.name}
                                {p.link ? (
                                  <span className="text-indigo-400 ml-2 font-normal">
                                    {p.link}
                                  </span>
                                ) : null}
                              </p>
                              <p className="text-white/45 mt-0.5">
                                {p.description}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {result.certifications?.length > 0 && (
                        <div>
                          <p className="text-xs text-white/30 uppercase tracking-widest mb-2">
                            Certifications
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {result.certifications.map((c, i) => (
                              <span key={i} className="feature-pill">
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {isOverflow && (
                        <div className="mt-2 pt-2.5 border-t-2 border-dashed border-red-500/70 flex items-center justify-between gap-2 text-xs text-red-400 font-semibold">
                          <span className="flex items-center gap-1.5">
                            <AlertTriangle size={13} /> PAGE 1 BREAK LINE
                            &mdash; Likely spills onto Page 2
                          </span>
                          <span>Try Compact Density</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => generateResumePDF(result, template)}
                      className="btn-primary py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
                    >
                      <Download size={16} /> Download PDF ({template})
                    </button>
                    <button
                      type="button"
                      onClick={handleShare}
                      disabled={sharing}
                      className="glass-card py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 hover:border-indigo-400/40 cursor-pointer"
                    >
                      <Share2 size={16} className="text-emerald-400" />
                      {sharing ? "Creating Link..." : "Share Public Link"}
                    </button>
                  </div>

                  {shareUrl && (
                    <div className="glass-card p-4 border-emerald-500/30 flex items-center justify-between flex-wrap gap-3 text-xs">
                      <span className="text-emerald-300 truncate">
                        {shareUrl}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(shareUrl);
                            toast.success("Copied!");
                          }}
                          className="feature-pill gap-1 cursor-pointer hover:text-white"
                        >
                          <Copy size={11} /> Copy
                        </button>
                        <Link
                          to={shareUrl.replace(window.location.origin, "")}
                          target="_blank"
                          className="feature-pill gap-1 text-indigo-300 hover:text-indigo-200"
                        >
                          Open <ExternalLink size={11} />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default BuildResumePage;
