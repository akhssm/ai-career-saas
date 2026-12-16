import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Loader2,
  Trash2,
} from "lucide-react";
import { server } from "../main";
import type {
  Analysis,
  CoverLetterData,
  HistoryItem,
  HistoryType,
  InterviewData,
  ResumeData,
} from "../types";
import {
  downloadCoverLetterPDF,
  downloadInterview,
  downloadReport,
  generateResumePDF,
} from "../utils";

const TYPE_TABS: { key: "all" | HistoryType; label: string }[] = [
  { key: "all", label: "All" },
  { key: "analyse", label: "Analyse" },
  { key: "job-matcher", label: "Job Matcher" },
  { key: "resume-build", label: "Resumes" },
  { key: "interview", label: "Interview" },
  { key: "cover-letter", label: "Cover Letters" },
];

const HistoryPage = () => {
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

  return (
    <div className="bg-page min-h-screen pt-20 px-4 md:px-8 pb-12">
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
                      {item.type !== "job-matcher" && (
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
                      <pre className="text-xs text-white/65 bg-black/25 p-4 rounded-xl overflow-x-auto max-h-96">
                        {JSON.stringify(item.result, null, 2)}
                      </pre>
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
