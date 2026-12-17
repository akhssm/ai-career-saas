import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { server } from "../main";
import type {
  Analysis,
  CoverLetterData,
  HistoryItem,
  HistoryType,
  InterviewData,
  Job,
  LinkedinData,
  ResumeData,
  SkillRoadmapData,
} from "../types";
import {
  downloadCoverLetterPDF,
  downloadInterview,
  downloadReport,
  generateResumePDF,
  scoreColor,
} from "../utils";

const TYPE_TABS: { key: "all" | HistoryType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "analyse", label: "Analyse" },
  { key: "job-matcher", label: "Job Matcher" },
  { key: "resume-build", label: "Resumes" },
  { key: "cover-letter", label: "Cover Letters" },
  { key: "interview", label: "Interview" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "roadmap", label: "Roadmap" },
];

function HistoryPreview({ item }: { item: HistoryItem }) {
  if (item.type === "analyse") {
    const a = item.result as Analysis;
    return (
      <div className="flex flex-col gap-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-white/60">{a.summary}</span>
          <span className={`text-lg font-black shrink-0 ${scoreColor(a.atsScore)}`}>
            {a.atsScore}/100
          </span>
        </div>
        {a.jdMatch && (
          <div className="flex flex-wrap gap-1.5">
            <span className="text-indigo-300 font-semibold mr-1">
              JD Match {a.jdMatch.score}%:
            </span>
            {a.jdMatch.missingKeywords?.slice(0, 6).map((k) => (
              <span
                key={k}
                className="feature-pill border-amber-500/30 text-amber-300"
              >
                Missing: {k}
              </span>
            ))}
          </div>
        )}
        {a.strengths?.slice(0, 3).map((s, i) => (
          <p key={i} className="text-white/60 flex items-center gap-1.5">
            <CheckCircle2 size={12} className="text-emerald-400 shrink-0" /> {s}
          </p>
        ))}
      </div>
    );
  }

  if (item.type === "job-matcher") {
    const jm = item.result as { summary: string; jobs: Job[] };
    return (
      <div className="flex flex-col gap-2.5 text-xs">
        <p className="text-white/60">{jm.summary}</p>
        <div className="grid sm:grid-cols-2 gap-2">
          {jm.jobs?.map((j, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-white/4 border border-white/8 flex justify-between gap-2"
            >
              <div>
                <p className="font-semibold text-white/85">{j.title}</p>
                <p className="text-white/40">
                  {j.company} • {j.location}
                </p>
              </div>
              <span className="font-bold text-emerald-400 shrink-0">
                {j.matchScore}%
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (item.type === "resume-build") {
    const r = item.result as ResumeData;
    return (
      <div className="flex flex-col gap-2 text-xs text-white/65">
        <p className="text-sm font-bold text-white">{r.name}</p>
        <p className="text-white/40">
          {[r.email, r.phone, r.location].filter(Boolean).join(" • ")}
        </p>
        {r.summary && <p className="leading-relaxed">{r.summary}</p>}
        {r.skills?.technical?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {r.skills.technical.slice(0, 10).map((s) => (
              <span key={s} className="feature-pill">
                {s}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (item.type === "cover-letter") {
    const cl = item.result as CoverLetterData;
    return (
      <div className="flex flex-col gap-2 text-xs text-white/65 leading-relaxed">
        <p className="font-semibold text-indigo-300">{cl.subject}</p>
        <p>{cl.greeting}</p>
        <p>{cl.opening}</p>
        {cl.bodyParagraphs?.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <p>{cl.closing}</p>
      </div>
    );
  }

  if (item.type === "interview") {
    const iv = item.result as InterviewData;
    return (
      <div className="flex flex-col gap-2 text-xs">
        <p className="font-semibold text-white/80">
          {iv.role} ({iv.round === "hr" ? "HR Round" : "Technical Round"})
        </p>
        {iv.questions?.slice(0, 5).map((q) => (
          <div
            key={q.id}
            className="bg-white/4 rounded-lg px-3 py-2 text-white/65"
          >
            <span className="text-indigo-400 font-bold mr-1.5">Q{q.id}.</span>
            {q.question}
          </div>
        ))}
      </div>
    );
  }

  if (item.type === "linkedin") {
    const li = item.result as LinkedinData;
    return (
      <div className="flex flex-col gap-2 text-xs text-white/65">
        {li.headlines?.[0] && (
          <p className="font-semibold text-white/85">{li.headlines[0]}</p>
        )}
        <p className="leading-relaxed whitespace-pre-line">{li.about}</p>
      </div>
    );
  }

  const rm = item.result as SkillRoadmapData;
  return (
    <div className="flex flex-col gap-2 text-xs text-white/65">
      <p className="font-semibold text-white/85">
        {rm.skill} • {rm.estimatedHoursPerDay}/day
      </p>
      <p>{rm.overview}</p>
      {rm.miniProject && (
        <p className="text-emerald-300/90">
          Mini-project: {rm.miniProject.title}
        </p>
      )}
    </div>
  );
}

const HistoryPage = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [filter, setFilter] = useState<"all" | HistoryType>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadHistory(activeFilter: "all" | HistoryType) {
    setLoading(true);
    try {
      const { data } = await axios.get(`${server}/api/history`, {
        params: activeFilter === "all" ? {} : { type: activeFilter },
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      setItems(data?.items || []);
    } catch {
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory(filter);
  }, [filter]);

  async function handleDelete(id: string) {
    try {
      await axios.delete(`${server}/api/history/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      setItems((prev) => prev.filter((x) => x._id !== id));
      toast.success("Removed from history");
    } catch {
      toast.error("Could not delete item");
    }
  }

  function handleExport(item: HistoryItem) {
    if (item.type === "analyse") downloadReport(item.result as Analysis);
    else if (item.type === "resume-build")
      generateResumePDF(item.result as ResumeData, "classic");
    else if (item.type === "interview")
      downloadInterview(item.result as InterviewData);
    else if (item.type === "cover-letter")
      downloadCoverLetterPDF(item.result as CoverLetterData);
  }

  const canExport = (t: HistoryType) =>
    t === "analyse" ||
    t === "resume-build" ||
    t === "interview" ||
    t === "cover-letter";

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-4xl mx-auto flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Saved History</h1>
            <p className="text-white/40 text-sm">
              Revisit, export, or manage your previous AI results.
            </p>
          </div>
        </div>

        <div className="glass-card p-1.5 flex flex-wrap gap-1.5">
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                filter === tab.key
                  ? "btn-primary"
                  : "text-white/45 hover:text-white/80"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={28} className="animate-spin text-indigo-400" />
          </div>
        ) : items.length === 0 ? (
          <div className="glass-card p-10 text-center text-white/40 text-sm">
            No saved items yet. Run any AI tool to see it saved here
            automatically.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => {
              const open = expandedId === item._id;
              return (
                <div key={item._id} className="glass-card overflow-hidden">
                  <div className="p-5 flex items-center justify-between gap-4 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="feature-pill uppercase text-[10px]">
                          {item.type}
                        </span>
                        <span className="text-xs text-white/35 flex items-center gap-1">
                          <Clock size={11} />
                          {new Date(item.createdAt).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="font-semibold text-white/85 mt-1.5 truncate">
                        {item.title}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.type === "resume-build" && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate("/resumebuilder", {
                              state: { resumeData: item.result as ResumeData },
                            })
                          }
                          className="feature-pill gap-1.5 cursor-pointer hover:border-indigo-400/40 hover:text-white"
                        >
                          <Pencil size={11} className="text-indigo-400" /> Open
                          in Builder
                        </button>
                      )}
                      {canExport(item.type) && (
                        <button
                          type="button"
                          onClick={() => handleExport(item)}
                          className="feature-pill gap-1.5 cursor-pointer hover:border-white/25 hover:text-white"
                        >
                          <Download size={11} /> Export
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedId(open ? null : item._id)}
                        className="feature-pill gap-1 cursor-pointer hover:border-white/25 hover:text-white"
                      >
                        {open ? (
                          <>
                            Hide <ChevronUp size={12} />
                          </>
                        ) : (
                          <>
                            View <ChevronDown size={12} />
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        aria-label="Delete history item"
                        className="p-2 rounded-full text-red-400/70 hover:text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {open && (
                    <div className="px-5 pb-5 border-t border-white/6 pt-4">
                      <HistoryPreview item={item} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPage;
