import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  Crown,
  FileEdit,
  FileText,
  History,
  Loader2,
  MessageSquare,
  ScanText,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { useAppData } from "../context/AppContext";
import { server } from "../main";
import type { Analysis, HistoryItem, JobApplication } from "../types";
import { scoreBar, scoreColor } from "../utils";

const QUICK_TOOLS = [
  {
    to: "/analyse",
    title: "Analyse Resume",
    desc: "ATS + Job Description match",
    Icon: ScanText,
    color: "text-indigo-400",
  },
  {
    to: "/jobmatcher",
    title: "Job Matcher",
    desc: "AI roles & live remote jobs",
    Icon: Briefcase,
    color: "text-emerald-400",
  },
  {
    to: "/resumebuilder",
    title: "Resume Builder",
    desc: "3 templates + inline edit",
    Icon: FileEdit,
    color: "text-pink-400",
  },
  {
    to: "/coverletter",
    title: "Cover Letter",
    desc: "Tailored pitch in seconds",
    Icon: FileText,
    color: "text-sky-400",
  },
  {
    to: "/interviewprep",
    title: "Interview Prep",
    desc: "Voice & AI answer grading",
    Icon: MessageSquare,
    color: "text-amber-400",
  },
  {
    to: "/linkedin",
    title: "LinkedIn & Outreach",
    desc: "Headlines, About & cold DMs",
    Icon: UserCheck,
    color: "text-sky-300",
  },
  {
    to: "/roadmap",
    title: "Skill Roadmap",
    desc: "7-day crash plan + mini project",
    Icon: BookOpen,
    color: "text-emerald-300",
  },
  {
    to: "/tracker",
    title: "Job Tracker",
    desc: "List & Kanban pipeline",
    Icon: BarChart3,
    color: "text-violet-400",
  },
  {
    to: "/plans",
    title: "Plans & Billing",
    desc: "Compare Free & Pro tiers",
    Icon: Crown,
    color: "text-amber-300",
  },
];

const DashboardPage = () => {
  const { user } = useAppData();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem("token"))
  );

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      return;
    }

    const headers = { Authorization: `Bearer ${token}` };
    Promise.all([
      axios.get(`${server}/api/history`, { headers }).catch(() => ({ data: { items: [] } })),
      axios
        .get(`${server}/api/applications`, { headers })
        .catch(() => ({ data: { applications: [] } })),
    ])
      .then(([histRes, appRes]) => {
        setHistory(histRes.data?.items || []);
        setApplications(appRes.data?.applications || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const isPro = Boolean(
    user?.subscription && new Date() < new Date(user.subscription)
  );
  const analyses = history.filter((h) => h.type === "analyse");
  const scores = analyses
    .map((a) => ({
      id: a._id,
      title: a.title,
      score: (a.result as Analysis)?.atsScore ?? 0,
      date: a.createdAt,
    }))
    .slice(0, 6)
    .reverse();

  const bestScore = scores.length
    ? Math.max(...scores.map((s) => s.score))
    : null;
  const activeApps = applications.filter(
    (a) => a.status === "applied" || a.status === "interview"
  ).length;

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">
              Welcome back,{" "}
              <span className="text-gradient">
                {user?.name?.split(" ")[0]}
              </span>
            </h1>
            <p className="text-white/40 text-sm mt-1">
              {user?.targetRole
                ? `Targeting: ${user.targetRole}`
                : "Set your target role & master resume in Account for 1-click reuse."}
            </p>
          </div>
          <Link
            to="/plans"
            className="feature-pill gap-1.5 hover:border-white/25 hover:text-white"
          >
            <Crown
              size={12}
              className={isPro ? "text-emerald-400" : "text-amber-400"}
            />
            {isPro
              ? "Pro Active"
              : `${Math.max(0, 3 - (user?.freeRequestsUsed ?? 0))} Free Left • Upgrade`}
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="glass-card p-5">
            <p className="text-xs text-white/40 uppercase tracking-wider">
              Saved AI Runs
            </p>
            <p className="text-2xl font-black mt-1">{history.length}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-white/40 uppercase tracking-wider">
              Best ATS Score
            </p>
            <p
              className={`text-2xl font-black mt-1 ${
                bestScore !== null ? scoreColor(bestScore) : "text-white/30"
              }`}
            >
              {bestScore !== null ? `${bestScore}%` : "—"}
            </p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-white/40 uppercase tracking-wider">
              Active Applications
            </p>
            <p className="text-2xl font-black mt-1 text-indigo-300">
              {activeApps}
            </p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-white/40 uppercase tracking-wider">
              Total Tracked Jobs
            </p>
            <p className="text-2xl font-black mt-1 text-emerald-300">
              {applications.length}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 size={26} className="animate-spin text-indigo-400" />
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="glass-card p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                  <TrendingUp size={13} className="text-emerald-400" /> ATS
                  Score Progression
                </p>
                <Link
                  to="/analyse"
                  className="text-xs text-indigo-300 hover:text-indigo-200"
                >
                  New Analysis →
                </Link>
              </div>

              {scores.length === 0 ? (
                <p className="text-sm text-white/35 py-6">
                  Run your first resume analysis to track ATS score improvements
                  over time.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {scores.map((s) => (
                    <div key={s.id} className="flex flex-col gap-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-white/70 truncate max-w-[220px]">
                          {s.title}
                        </span>
                        <span className={`font-bold ${scoreColor(s.score)}`}>
                          {s.score}/100
                        </span>
                      </div>
                      <div className="h-1.5 bg-white/8 rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-linear-to-r ${scoreBar(
                            s.score
                          )} rounded-full`}
                          style={{ width: `${s.score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-white/40 uppercase tracking-widest flex items-center gap-1.5">
                  <History size={13} className="text-indigo-400" /> Recent
                  Activity
                </p>
                <Link
                  to="/history"
                  className="text-xs text-indigo-300 hover:text-indigo-200"
                >
                  View All →
                </Link>
              </div>

              {history.length === 0 ? (
                <p className="text-sm text-white/35 py-6">
                  Your saved resumes, cover letters, and interview sessions will
                  appear here.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {history.slice(0, 5).map((item) => (
                    <div
                      key={item._id}
                      className="flex items-center justify-between gap-3 bg-white/4 border border-white/6 rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-white/80 truncate">
                        {item.title}
                      </span>
                      <span className="text-white/35 uppercase text-[10px] shrink-0">
                        {item.type}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <div>
          <p className="text-xs text-white/35 uppercase tracking-widest mb-3">
            Career Workspace
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {QUICK_TOOLS.map(({ to, title, desc, Icon, color }) => (
              <Link
                key={to}
                to={to}
                className="glass-card p-5 flex items-center justify-between gap-3 hover:border-white/20 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                    <Icon size={18} className={color} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white/90">
                      {title}
                    </p>
                    <p className="text-xs text-white/40">{desc}</p>
                  </div>
                </div>
                <ArrowRight
                  size={15}
                  className="text-white/25 group-hover:text-white/70 transition-colors shrink-0"
                />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
