import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAppData } from "../context/AppContext";
import {
  AiErrorBanner,
  AiPageHeader,
  MasterResumeButton,
} from "../components/AiHelpers";
import { HorizontalBarGraph } from "../components/Charts";
import type { Job, LiveJob } from "../types";
import {
  createSampleResumePDFBase64,
  getErrorMessage,
  matchBg,
  matchColor,
  toBase64,
} from "../utils";
import axios from "axios";
import { server } from "../main";
import {
  BookmarkPlus,
  Briefcase,
  ChevronRight,
  ExternalLink,
  FileText,
  Globe,
  Loader2,
  Plus,
  Sparkles,
  Upload,
  X,
} from "lucide-react";

interface Result {
  jobs: Job[];
  summary: string;
}

const JobMatcherPage = () => {
  const { user, refreshUser } = useAppData();
  const [mode, setMode] = useState<"manual" | "resume">("manual");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setskill] = useState("");
  const [experience, setExp] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [savedPdfBase64, setSavedPdfBase64] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [liveJobs, setLiveJobs] = useState<LiveJob[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveQuery, setLiveQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function addSkill() {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) setSkills((p) => [...p, s]);
    setskill("");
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

  async function saveToTracker(item: {
    role: string;
    company: string;
    location: string;
    salary?: string;
    jobUrl?: string;
  }) {
    try {
      await axios.post(
        `${server}/api/applications`,
        {
          role: item.role,
          company: item.company,
          location: item.location,
          salary: item.salary || "",
          jobUrl: item.jobUrl || "",
          status: "saved",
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

    if (mode === "manual" && (!skills.length || !experience.trim())) {
      return setError("Please add at least one skill and your experience.");
    }
    if (mode === "resume" && !file && !savedPdfBase64) {
      return setError("Please upload your resume pdf.");
    }

    setLoading(true);
    try {
      const payload: {
        mode: "manual" | "resume";
        skills?: string[];
        experience?: string;
        pdfBase64?: string;
      } =
        mode === "manual"
          ? { mode, skills, experience }
          : { mode, pdfBase64: savedPdfBase64 || (await toBase64(file!)) };

      const { data } = await axios.post(
        `${server}/api/ai/job-matcher`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      setResult(data);
      refreshUser();
      const firstTitle = data?.jobs?.[0]?.title;
      if (firstTitle) {
        fetchLiveOpenings(firstTitle);
      }
    } catch (error: unknown) {
      setError(getErrorMessage(error, "Failed to fetch job matches."));
    } finally {
      setLoading(false);
    }
  }

  async function fetchLiveOpenings(query: string) {
    setLiveQuery(query);
    setLiveLoading(true);
    try {
      const { data } = await axios.get(`${server}/api/ai/live-jobs`, {
        params: { query },
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      setLiveJobs(data?.jobs || []);
    } catch {
      setLiveJobs([]);
    } finally {
      setLiveLoading(false);
    }
  }

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <AiPageHeader
          icon={Briefcase}
          iconColor="text-emerald-400"
          title="Smart Job Matcher"
          subtitle="Find best-fit job roles, browse live remote openings, and save leads to your Tracker."
        />
        <div className="glass-card p-1.5 flex gap-1.5">
          {(["manual", "resume"] as const).map((m) => (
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
              {m === "manual" ? "Enter Skills Manually" : "Upload Resume"}
            </button>
          ))}
        </div>

        {mode === "manual" && (
          <div className="glass-card p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-xs text-white/30 uppercase tracking-widest">
                Your Skills
              </label>
              <div className="flex gap-2">
                <input
                  value={skillInput}
                  onChange={(e) => setskill(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addSkill()}
                  placeholder="e.g. React, Python, SQL..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-indigo-500/50 transition-colors"
                />
                <button
                  onClick={addSkill}
                  className="btn-primary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
                >
                  <Plus size={14} /> Add
                </button>
              </div>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {skills.map((s) => (
                    <span className="feature-pill gap-2" key={s}>
                      {s}{" "}
                      <button
                        onClick={() => {
                          setSkills((p) => p.filter((x) => x !== s));
                        }}
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-white/30 uppercase tracking-widest">
                Experience & Background
              </label>
              <textarea
                value={experience}
                onChange={(e) => setExp(e.target.value)}
                rows={4}
                placeholder="e.g. 2 Years of frontend development, worked on e-commerce projects, familier with agile teams..."
                className=" bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-indigo-500/50 transition-colors"
              />
            </div>
          </div>
        )}

        {mode === "resume" && (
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
                  ? `Using Master Resume: ${user?.defaultResumeName || "PDF"}`
                  : "Drop your resume here"}
              </p>
              <p className="text-white/35 text-sm mt-0.5">
                or click to browse • PDF only • max 5MB
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-2">
                <MasterResumeButton
                  hasMasterResume={user?.hasMasterResume}
                  resumeName={user?.defaultResumeName}
                  onLoaded={({ defaultResumeBase64 }) => {
                    setFile(null);
                    setSavedPdfBase64(defaultResumeBase64);
                    setError("");
                  }}
                />
                <button
                  type="button"
                  onClick={async (e) => {
                    e.stopPropagation();
                    const sample = await createSampleResumePDFBase64();
                    setFile(null);
                    setSavedPdfBase64(sample);
                    setError("");
                    toast.success("Sample resume loaded — click Find Best Jobs!");
                  }}
                  className="feature-pill gap-1.5 px-3.5 py-1.5 cursor-pointer hover:border-white/25 hover:text-white"
                >
                  <Sparkles size={11} className="text-emerald-400" /> Use
                  Sample Resume
                </button>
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
            onClick={handleSubmit}
            className="btn-primary py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Briefcase size={16} /> Find Matching Jobs
          </button>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 size={36} className="text-indigo-400 animate-spin" />
            <p className="text-white/40 text-sm">
              Find your best job matches...
            </p>
          </div>
        )}

        {result && !loading && (
          <div className="flex flex-col gap-4">
            <div className="glass-card p-5">
              <p className="text-xs text-white/30 uppercase tracking-widest mb-2">
                Summary
              </p>
              <p className="text-sm text-white/60 leading-relaxed">
                {result.summary}
              </p>
            </div>

            {result.jobs.length > 0 && (
              <div className="glass-card p-5 flex flex-col gap-3">
                <p className="text-xs text-white/40 uppercase tracking-widest">
                  Role Match Comparison Bar Graph
                </p>
                <HorizontalBarGraph
                  rows={result.jobs.map((j) => ({
                    label: j.title,
                    value: j.matchScore,
                    subLabel: j.company,
                    color:
                      j.matchScore >= 80
                        ? "linear-gradient(90deg, #10b981 0%, #34d399 100%)"
                        : "linear-gradient(90deg, #6366f1 0%, #38bdf8 100%)",
                  }))}
                />
              </div>
            )}

            {result.jobs.map((job, i) => (
              <div
                key={i}
                className={`glass-card p-6 flex flex-col gap-4 border ${matchBg(
                  job.matchScore
                )}`}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="font-bold text-white">{job.title}</h3>
                    <p className="text-white/45 text-sm mt-0.5">
                      {job.company} • {job.location} • {job.type}
                    </p>
                  </div>

                  <span
                    className={`text-2xl font-black shrink-0 ${matchColor(
                      job.matchScore
                    )}`}
                  >
                    {job.matchScore}%
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <span key={s} className="feature-pill">
                      {s}
                    </span>
                  ))}
                </div>

                <div className="divider-subtle" />

                <div className="flex flex-col gap-2">
                  <p className="text-xs text-white/30 uppercase tracking-widest">
                    Why you match
                  </p>
                  <p className="text-sm text-white/55 leading-relaxed">
                    {job.whyMatch}
                  </p>
                </div>

                <div className="flex items-start gap-2 text-sm text-white/60 bg-white/4 rounded-xl p-3">
                  <ChevronRight
                    size={14}
                    className="text-indigo-400 shrink-0 mt-0.5"
                  />
                  {job.applyTip}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fetchLiveOpenings(job.title)}
                    className="feature-pill gap-1.5 hover:border-indigo-400/40 hover:text-white cursor-pointer"
                  >
                    <Globe size={11} className="text-emerald-400" /> Find Live
                    Remote Roles
                  </button>
                  <a
                    href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(
                      job.title
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="feature-pill gap-1.5 hover:border-white/25 hover:text-white"
                  >
                    LinkedIn <ExternalLink size={10} />
                  </a>
                  <a
                    href={`https://www.indeed.com/jobs?q=${encodeURIComponent(
                      job.title
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="feature-pill gap-1.5 hover:border-white/25 hover:text-white"
                  >
                    Indeed <ExternalLink size={10} />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      saveToTracker({
                        role: job.title,
                        company: job.company,
                        location: job.location,
                      })
                    }
                    className="feature-pill gap-1.5 hover:border-indigo-400/40 hover:text-white cursor-pointer"
                  >
                    <BookmarkPlus size={11} className="text-indigo-400" /> Save
                    to Tracker
                  </button>
                </div>
              </div>
            ))}

            {(liveLoading || liveJobs.length > 0) && (
              <div className="glass-card p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                    <Globe size={12} className="text-emerald-400" /> Live Remote
                    Openings {liveQuery ? `· ${liveQuery}` : ""}
                  </p>
                  {liveLoading && (
                    <Loader2 size={14} className="animate-spin text-indigo-400" />
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {liveJobs.map((lj) => (
                    <div
                      key={lj.id}
                      className="p-4 rounded-xl bg-white/4 border border-white/8 hover:border-emerald-400/30 transition-colors flex flex-col gap-2"
                    >
                      <a
                        href={lj.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-start justify-between gap-2"
                      >
                        <span className="text-sm font-semibold text-white/85 hover:underline">
                          {lj.title}
                        </span>
                        <ExternalLink
                          size={12}
                          className="text-white/35 shrink-0 mt-1"
                        />
                      </a>
                      <span className="text-xs text-white/45">
                        {lj.company} • {lj.location}
                      </span>
                      <div className="flex items-center justify-between gap-2 mt-auto pt-1">
                        <span className="text-[11px] text-emerald-400/80">
                          {lj.salary || lj.type}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            saveToTracker({
                              role: lj.title,
                              company: lj.company,
                              location: lj.location,
                              salary: lj.salary,
                              jobUrl: lj.url,
                            })
                          }
                          className="text-[11px] text-indigo-300 hover:text-indigo-200 cursor-pointer flex items-center gap-1"
                        >
                          <BookmarkPlus size={11} /> Save
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobMatcherPage;
