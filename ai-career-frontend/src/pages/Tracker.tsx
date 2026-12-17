import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Briefcase,
  Calendar,
  Check,
  Columns3,
  ExternalLink,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { server } from "../main";
import type { ApplicationStatus, JobApplication } from "../types";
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
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    role: string;
    company: string;
    location: string;
    salary: string;
    jobUrl: string;
    followUpDate: string;
    notes: string;
  }>({
    role: "",
    company: "",
    location: "",
    salary: "",
    jobUrl: "",
    followUpDate: "",
    notes: "",
  });

  async function loadApplications() {
    setLoading(true);
    try {
      const { data } = await axios.get(`${server}/api/applications`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setApplications(data?.applications || []);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to load applications"));
    } finally {
      setLoading(false);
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
          <div className="flex items-center gap-2">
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
