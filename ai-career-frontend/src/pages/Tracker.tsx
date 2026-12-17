import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  BadgeIndianRupee,
  BarChart3,
  Briefcase,
  Calendar,
  Check,
  Columns3,
  Copy,
  ExternalLink,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { server } from "../main";
import { DonutChart, HorizontalBarGraph } from "../components/Charts";
import type {
  ApplicationStatus,
  HistoryItem,
  JobApplication,
  OfferNegotiationPack,
} from "../types";
import { getErrorMessage } from "../utils";

const STATUSES: { key: ApplicationStatus; label: string; badge: string }[] = [
  {
    key: "saved",
    label: "Saved",
    badge: "bg-slate-500/15 border-slate-400/25 text-slate-300",
  },
  {
    key: "applied",
    label: "Applied",
    badge: "bg-indigo-500/15 border-indigo-400/30 text-indigo-300",
  },
  {
    key: "interview",
    label: "Interview",
    badge: "bg-amber-500/15 border-amber-400/30 text-amber-300",
  },
  {
    key: "offer",
    label: "Offer",
    badge: "bg-emerald-500/15 border-emerald-400/30 text-emerald-300",
  },
  {
    key: "rejected",
    label: "Rejected",
    badge: "bg-red-500/15 border-red-400/25 text-red-300",
  },
];

const TrackerPage = () => {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [filter, setFilter] = useState<"all" | ApplicationStatus>("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "board">("list");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("Remote");
  const [salary, setSalary] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [status, setStatus] = useState<ApplicationStatus>("applied");
  const [notes, setNotes] = useState("");
  const [resumeVariant, setResumeVariant] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(true);
  const [variantSuggestions, setVariantSuggestions] = useState<string[]>([]);

  // Offer Negotiation Pack state
  const [offerTargetApp, setOfferTargetApp] = useState<JobApplication | null>(null);
  const [offerMarket, setOfferMarket] = useState<"india" | "global">("india");
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerPack, setOfferPack] = useState<OfferNegotiationPack | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    role: string;
    company: string;
    location: string;
    salary: string;
    jobUrl: string;
    followUpDate: string;
    resumeVariant: string;
    notes: string;
  }>({
    role: "",
    company: "",
    location: "",
    salary: "",
    jobUrl: "",
    followUpDate: "",
    resumeVariant: "",
    notes: "",
  });

  async function loadApplications() {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${localStorage.getItem("token")}` };
      const [appRes, histRes] = await Promise.all([
        axios.get(`${server}/api/applications`, { headers }),
        axios
          .get(`${server}/api/history`, { headers })
          .catch(() => ({ data: { items: [] } })),
      ]);
      setApplications(appRes.data?.applications || []);
      const resumeTitles = (histRes.data?.items || ([] as HistoryItem[]))
        .filter((h: HistoryItem) => h.type === "resume-build")
        .map((h: HistoryItem) => h.title);
      setVariantSuggestions(
        Array.from(
          new Set(["V1 Master Resume", "V2 Backend Tailored", ...resumeTitles])
        ).slice(0, 8)
      );
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to load applications"));
    } finally {
      setLoading(false);
    }
  }

  async function runOfferPack(app: JobApplication, mkt: "india" | "global") {
    setOfferTargetApp(app);
    setOfferMarket(mkt);
    setOfferLoading(true);
    setOfferPack(null);
    try {
      const { data } = await axios.post(
        `${server}/api/ai/offer-negotiation`,
        {
          role: app.role,
          company: app.company,
          currentSalary: app.salary || "",
          market: mkt,
          notes: app.notes || "",
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setOfferPack(data);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not generate negotiation pack"));
    } finally {
      setOfferLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!role.trim() || !company.trim()) {
      toast.error("Role and company are required");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await axios.post(
        `${server}/api/applications`,
        {
          role: role.trim(),
          company: company.trim(),
          location: location.trim() || "Remote",
          salary: salary.trim(),
          jobUrl: jobUrl.trim(),
          followUpDate: followUpDate || null,
          status,
          resumeVariant: resumeVariant.trim(),
          notes: notes.trim(),
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setApplications((prev) => [data.application, ...prev]);
      setRole("");
      setCompany("");
      setLocation("Remote");
      setSalary("");
      setJobUrl("");
      setFollowUpDate("");
      setResumeVariant("");
      setNotes("");
      setShowForm(false);
      toast.success("Application added");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not save application"));
    } finally {
      setSubmitting(false);
    }
  }

  async function updateApp(
    id: string,
    patch: Partial<{
      role: string;
      company: string;
      location: string;
      salary: string;
      jobUrl: string;
      followUpDate: string | null;
      resumeVariant: string;
      status: ApplicationStatus;
      notes: string;
    }>
  ) {
    try {
      const { data } = await axios.patch(
        `${server}/api/applications/${id}`,
        patch,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setApplications((prev) =>
        prev.map((item) => (item._id === id ? data.application : item))
      );
      setEditingId(null);
      toast.success("Updated");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update"));
    }
  }

  async function removeApp(id: string) {
    try {
      await axios.delete(`${server}/api/applications/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setApplications((prev) => prev.filter((item) => item._id !== id));
      toast.success("Deleted");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to delete"));
    }
  }

  function startEdit(app: JobApplication) {
    setEditingId(app._id);
    setEditDraft({
      role: app.role,
      company: app.company,
      location: app.location,
      salary: app.salary || "",
      jobUrl: app.jobUrl || "",
      followUpDate: app.followUpDate
        ? String(app.followUpDate).slice(0, 10)
        : "",
      resumeVariant: app.resumeVariant || "",
      notes: app.notes || "",
    });
  }

  const counts = STATUSES.reduce<Record<ApplicationStatus, number>>(
    (acc, s) => {
      acc[s.key] = applications.filter((a) => a.status === s.key).length;
      return acc;
    },
    { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 }
  );

  const query = search.trim().toLowerCase();
  const visible = applications.filter((a) => {
    const matchesStatus = filter === "all" || a.status === filter;
    const matchesSearch =
      !query ||
      a.role.toLowerCase().includes(query) ||
      a.company.toLowerCase().includes(query) ||
      (a.notes || "").toLowerCase().includes(query);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-6xl mx-auto flex flex-col gap-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Briefcase size={20} className="text-indigo-400" />
              Job Application Tracker
            </h1>
            <p className="text-white/40 text-sm">
              Track every opportunity from Saved to Offer.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {applications.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAnalytics((v) => !v)}
                className={`feature-pill gap-1.5 px-3 py-2 cursor-pointer ${
                  showAnalytics ? "border-indigo-400/50 text-indigo-200" : ""
                }`}
              >
                <BarChart3 size={13} /> {showAnalytics ? "Hide" : "Show"} Charts
              </button>
            )}
            <div className="glass-card p-1 flex gap-1">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 cursor-pointer ${
                  viewMode === "list"
                    ? "btn-primary"
                    : "text-white/50 hover:text-white"
                }`}
              >
                <List size={13} /> List
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode("board");
                  setFilter("all");
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 cursor-pointer ${
                  viewMode === "board"
                    ? "btn-primary"
                    : "text-white/50 hover:text-white"
                }`}
              >
                <Columns3 size={13} /> Kanban
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="btn-primary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
            >
              {showForm ? <X size={14} /> : <Plus size={14} />}
              {showForm ? "Cancel" : "Add Application"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STATUSES.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => {
                setViewMode("list");
                setFilter(filter === s.key ? "all" : s.key);
              }}
              className={`glass-card p-4 text-left cursor-pointer transition-all ${
                filter === s.key
                  ? "border-indigo-400/50"
                  : "hover:border-white/20"
              }`}
            >
              <p className="text-xs text-white/40 uppercase tracking-wider">
                {s.label}
              </p>
              <p className="text-2xl font-black mt-1">{counts[s.key]}</p>
            </button>
          ))}
        </div>

        {applications.length > 0 && showAnalytics && (() => {
          const donutSegments = [
            { label: "Saved", value: counts.saved, color: "#94a3b8" },
            { label: "Applied", value: counts.applied, color: "#6366f1" },
            { label: "Interview", value: counts.interview, color: "#f59e0b" },
            { label: "Offer", value: counts.offer, color: "#34d399" },
            { label: "Rejected", value: counts.rejected, color: "#f87171" },
          ];
          const vStats = new Map<string, { sent: number; callbacks: number }>();
          applications.forEach((a) => {
            const key = a.resumeVariant?.trim() || "Master / Unassigned";
            const cur = vStats.get(key) || { sent: 0, callbacks: 0 };
            cur.sent += 1;
            if (a.status === "interview" || a.status === "offer") {
              cur.callbacks += 1;
            }
            vStats.set(key, cur);
          });
          const abRows = Array.from(vStats.entries())
            .map(([label, st]) => ({
              label,
              value: Math.round((st.callbacks / st.sent) * 100),
              subLabel: `${st.callbacks}/${st.sent} callbacks`,
              color:
                st.callbacks > 0
                  ? "linear-gradient(90deg, #10b981 0%, #34d399 100%)"
                  : "linear-gradient(90deg, #6366f1 0%, #818cf8 100%)",
            }))
            .sort((a, b) => b.value - a.value);

          return (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="glass-card p-5 flex flex-col gap-3">
                <p className="text-xs text-white/40 uppercase tracking-widest">
                  Application Status Pie Chart
                </p>
                <DonutChart
                  segments={donutSegments}
                  centerValue={applications.length}
                  centerSubLabel="Jobs"
                  size={150}
                />
              </div>
              <div className="glass-card p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-white/40 uppercase tracking-widest">
                    Resume Variant A/B Conversion
                  </p>
                  <span className="text-[11px] text-white/35">
                    Interview + Offer rate
                  </span>
                </div>
                <HorizontalBarGraph rows={abRows} />
              </div>
            </div>
          );
        })()}

        {offerTargetApp && (
          <div className="glass-card p-6 border-emerald-500/35 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-300 flex items-center gap-1.5">
                  <Sparkles size={13} /> Offer Counter-Offer &amp; Negotiation Pack
                </p>
                <h3 className="text-base font-bold text-white mt-0.5">
                  {offerTargetApp.role} at {offerTargetApp.company}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => runOfferPack(offerTargetApp, "india")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    offerMarket === "india"
                      ? "btn-primary"
                      : "bg-white/5 text-white/60"
                  }`}
                >
                  India CTC (INR)
                </button>
                <button
                  type="button"
                  onClick={() => runOfferPack(offerTargetApp, "global")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    offerMarket === "global"
                      ? "btn-primary"
                      : "bg-white/5 text-white/60"
                  }`}
                >
                  Global (USD)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOfferTargetApp(null);
                    setOfferPack(null);
                  }}
                  className="p-1.5 rounded-lg bg-white/5 text-white/50 hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {offerLoading ? (
              <div className="flex items-center gap-2 text-xs text-white/60 py-4">
                <Loader2 size={16} className="animate-spin text-emerald-400" />{" "}
                Crafting tailored negotiation anchor &amp; email script...
              </div>
            ) : (
              offerPack && (
                <div className="grid md:grid-cols-2 gap-4 text-xs">
                  <div className="flex flex-col gap-2.5 bg-white/4 border border-white/8 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-white/45 uppercase text-[10px] tracking-wider">
                        {offerPack.marketLabel}
                      </span>
                      <span className="font-bold text-emerald-300">
                        Anchor: {offerPack.anchorTarget}
                      </span>
                    </div>
                    {offerPack.breakdown?.map((row) => (
                      <div
                        key={row.label}
                        className="flex justify-between gap-2 border-t border-white/6 pt-2"
                      >
                        <span className="text-white/50">{row.label}</span>
                        <span className="font-semibold text-white/90 text-right">
                          {row.value}
                        </span>
                      </div>
                    ))}
                    <div className="pt-1">
                      <p className="text-[11px] font-semibold text-indigo-300 mb-1">
                        Key Leverage Points
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-white/65">
                        {offerPack.leveragePoints?.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 bg-white/4 border border-white/8 rounded-xl p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white/85">
                        Ready-to-Send Recruiter Counter Email
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(offerPack.counterEmail);
                          toast.success("Counter email copied!");
                        }}
                        className="feature-pill gap-1 cursor-pointer hover:text-white"
                      >
                        <Copy size={11} /> Copy
                      </button>
                    </div>
                    <p className="text-white/70 leading-relaxed whitespace-pre-line">
                      {offerPack.counterEmail}
                    </p>
                  </div>
                </div>
              )
            )}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleCreate}
            className="glass-card p-6 flex flex-col gap-4"
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role (e.g. Frontend Engineer)"
                className="input-field"
              />
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company (e.g. Vercel)"
                className="input-field"
              />
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location (e.g. Remote)"
                className="input-field"
              />
              <input
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="Salary / CTC (optional)"
                className="input-field"
              />
              <input
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="Job URL (optional)"
                className="input-field"
              />
              <div className="flex gap-2">
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as ApplicationStatus)
                  }
                  className="input-field bg-[#0d1220]"
                >
                  {STATUSES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  title="Follow-up reminder date"
                  className="input-field"
                />
              </div>
              <input
                value={resumeVariant}
                onChange={(e) => setResumeVariant(e.target.value)}
                list="resume-variant-options"
                placeholder="Resume Variant used (e.g. V2 Backend)"
                className="input-field"
              />
              <datalist id="resume-variant-options">
                {variantSuggestions.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Notes, recruiter contact, or interview dates..."
              className="input-field resize-y"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary px-5 py-2.5 rounded-xl text-xs"
              >
                {submitting ? "Saving..." : "Save Application"}
              </button>
            </div>
          </form>
        )}

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="relative w-full sm:w-72">
            <Search
              size={14}
              className="text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search role, company, or notes..."
              className="input-field pl-9 py-2 text-xs"
            />
          </div>

          {viewMode === "list" && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`feature-pill cursor-pointer ${
                  filter === "all" ? "border-indigo-400/50 text-white" : ""
                }`}
              >
                All ({applications.length})
              </button>
              {STATUSES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setFilter(s.key)}
                  className={`feature-pill cursor-pointer ${
                    filter === s.key ? "border-indigo-400/50 text-white" : ""
                  }`}
                >
                  {s.label} ({counts[s.key]})
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 size={28} className="animate-spin text-indigo-400" />
          </div>
        ) : viewMode === "board" ? (
          <div className="grid md:grid-cols-5 gap-3 items-start">
            {STATUSES.map((col) => {
              const colApps = visible.filter((a) => a.status === col.key);
              return (
                <div
                  key={col.key}
                  className="glass-card p-3 flex flex-col gap-2.5 min-h-[260px]"
                >
                  <div className="flex items-center justify-between px-1 pb-2 border-b border-white/6">
                    <span className="text-xs font-bold uppercase tracking-wider text-white/75">
                      {col.label}
                    </span>
                    <span className="text-[11px] text-white/40">
                      {colApps.length}
                    </span>
                  </div>
                  {colApps.length === 0 ? (
                    <p className="text-[11px] text-white/25 text-center py-6">
                      Empty
                    </p>
                  ) : (
                    colApps.map((app) => (
                      <div
                        key={app._id}
                        className="p-3 rounded-xl bg-white/4 border border-white/8 flex flex-col gap-2 text-xs"
                      >
                        <p className="font-semibold text-white/90">
                          {app.role}
                        </p>
                        <p className="text-white/45 text-[11px]">
                          {app.company}
                        </p>
                        <select
                          value={app.status}
                          onChange={(e) =>
                            updateApp(app._id, {
                              status: e.target.value as ApplicationStatus,
                            })
                          }
                          className="bg-[#0d1220] border border-white/10 rounded-lg px-2 py-1 text-[11px] text-white/80"
                        >
                          {STATUSES.map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        ) : visible.length === 0 ? (
          <div className="glass-card p-10 text-center text-white/40 text-sm">
            No applications match. Add one above or click{" "}
            <strong className="text-white/70">Save to Tracker</strong> from
            JobMatcher or CoverLetter.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {visible.map((app) => {
              const badge =
                STATUSES.find((s) => s.key === app.status)?.badge || "";
              const isEditing = editingId === app._id;
              return (
                <div
                  key={app._id}
                  className="glass-card p-5 flex flex-col gap-3"
                >
                  {isEditing ? (
                    <div className="flex flex-col gap-3">
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        <input
                          value={editDraft.role}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, role: e.target.value })
                          }
                          placeholder="Role"
                          className="input-field py-2 text-xs"
                        />
                        <input
                          value={editDraft.company}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              company: e.target.value,
                            })
                          }
                          placeholder="Company"
                          className="input-field py-2 text-xs"
                        />
                        <input
                          value={editDraft.location}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              location: e.target.value,
                            })
                          }
                          placeholder="Location"
                          className="input-field py-2 text-xs"
                        />
                        <input
                          value={editDraft.salary}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              salary: e.target.value,
                            })
                          }
                          placeholder="Salary"
                          className="input-field py-2 text-xs"
                        />
                        <input
                          value={editDraft.jobUrl}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              jobUrl: e.target.value,
                            })
                          }
                          placeholder="Job URL"
                          className="input-field py-2 text-xs"
                        />
                        <input
                          type="date"
                          value={editDraft.followUpDate}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              followUpDate: e.target.value,
                            })
                          }
                          className="input-field py-2 text-xs"
                        />
                        <input
                          value={editDraft.resumeVariant}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              resumeVariant: e.target.value,
                            })
                          }
                          list="resume-variant-options"
                          placeholder="Resume Variant (e.g. V2 Backend)"
                          className="input-field py-2 text-xs"
                        />
                      </div>
                      <textarea
                        value={editDraft.notes}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, notes: e.target.value })
                        }
                        rows={2}
                        placeholder="Notes..."
                        className="input-field text-xs resize-y"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="feature-pill cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateApp(app._id, {
                              ...editDraft,
                              followUpDate: editDraft.followUpDate || null,
                            })
                          }
                          className="btn-primary px-4 py-1.5 rounded-full text-xs flex items-center gap-1"
                        >
                          <Check size={12} /> Save Changes
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-white">{app.role}</h3>
                            <span
                              className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${badge}`}
                            >
                              {app.status}
                            </span>
                            {app.resumeVariant && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-400/25 text-indigo-200">
                                {app.resumeVariant}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-white/45 mt-1">
                            {app.company} • {app.location}
                            {app.salary ? ` • ${app.salary}` : ""}
                            {app.followUpDate && (
                              <span className="inline-flex items-center gap-1 ml-2 text-amber-300/80">
                                <Calendar size={11} /> Follow-up{" "}
                                {new Date(app.followUpDate).toLocaleDateString(
                                  "en-IN",
                                  { day: "numeric", month: "short" }
                                )}
                              </span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          {(app.status === "offer" ||
                            app.status === "interview") && (
                            <button
                              type="button"
                              onClick={() => runOfferPack(app, offerMarket)}
                              className="feature-pill gap-1 border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/15 cursor-pointer"
                            >
                              <BadgeIndianRupee size={12} /> Offer Script
                            </button>
                          )}
                          <select
                            value={app.status}
                            onChange={(e) =>
                              updateApp(app._id, {
                                status: e.target.value as ApplicationStatus,
                              })
                            }
                            className="bg-[#0d1220] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
                          >
                            {STATUSES.map((s) => (
                              <option key={s.key} value={s.key}>
                                {s.label}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() => startEdit(app)}
                            aria-label="Edit application"
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white cursor-pointer"
                          >
                            <Pencil size={13} />
                          </button>

                          {app.jobUrl && (
                            <a
                              href={app.jobUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="Open job link"
                              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
                            >
                              <ExternalLink size={13} />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => removeApp(app._id)}
                            aria-label="Delete application"
                            className="p-2 rounded-lg text-red-400/70 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {app.notes && (
                        <p className="text-xs text-white/55 bg-white/4 rounded-lg px-3 py-2">
                          {app.notes}
                        </p>
                      )}
                    </>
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

export default TrackerPage;
