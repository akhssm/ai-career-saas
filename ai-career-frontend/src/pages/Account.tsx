import { useEffect, useRef, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Calendar,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  FileText,
  History,
  KeyRound,
  LogOut,
  Mail,
  Receipt,
  Save,
  Share2,
  Trash2,
  Upload,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAppData } from "../context/AppContext";
import { server } from "../main";
import type { PaymentRecord, SharedResumeSummary } from "../types";
import { getErrorMessage, toBase64 } from "../utils";

const Account = () => {
  const { user, setUser, LogoutUser } = useAppData();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [shares, setShares] = useState<SharedResumeSummary[]>([]);
  const [name, setName] = useState(user?.name || "");
  const [targetRole, setTargetRole] = useState(user?.targetRole || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const resumeRef = useRef<HTMLInputElement>(null);

  const isPro = user?.subscription && new Date() < new Date(user.subscription);
  const freeLeft = Math.max(0, 3 - (user?.freeRequestsUsed ?? 0));
  const hasPassword =
    user?.authProvider === "local" || user?.authProvider === "both";

  useEffect(() => {
    setName(user?.name || "");
    setTargetRole(user?.targetRole || "");
  }, [user?.name, user?.targetRole]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };
    axios
      .get(`${server}/api/payment/history`, { headers })
      .then(({ data }) => setPayments(data?.payments || []))
      .catch(() => {});
    axios
      .get(`${server}/api/share/mine`, { headers })
      .then(({ data }) => setShares(data?.shares || []))
      .catch(() => {});
  }, []);

  async function revokeShare(shareId: string) {
    try {
      await axios.delete(`${server}/api/share/${shareId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setShares((prev) => prev.filter((s) => s.shareId !== shareId));
      toast.success("Share link revoked");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not revoke link"));
    }
  }

  async function saveProfile(extra?: {
    defaultResumeName?: string;
    defaultResumeBase64?: string;
  }) {
    setSavingProfile(true);
    try {
      const { data } = await axios.put(
        `${server}/api/user/profile`,
        {
          name: name.trim() || user?.name,
          targetRole: targetRole.trim(),
          ...extra,
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setUser(data.user);
      toast.success("Profile saved");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Failed to update profile"));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleMasterResumeUpload(file: File) {
    if (file.type !== "application/pdf") {
      toast.error("Please upload a PDF file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be under 5MB");
      return;
    }

    const pdfBase64 = await toBase64(file);
    await saveProfile({
      defaultResumeName: file.name,
      defaultResumeBase64: pdfBase64,
    });
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }

    setSavingPassword(true);
    try {
      const { data } = await axios.put(
        `${server}/api/user/password`,
        { currentPassword, newPassword },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setUser(data.user);
      setCurrentPassword("");
      setNewPassword("");
      toast.success(data.message || "Password updated");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not update password"));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="flex-1 flex items-start justify-center px-4 pt-24 pb-12">
      <div className="w-full max-w-xl flex flex-col gap-5">
        <div className="glass-card p-6 flex items-center gap-4">
          <img
            src={user?.image || "/user.png"}
            alt={user?.name || "User"}
            className="w-16 h-16 rounded-2xl object-cover ring-2 ring-white/10"
          />

          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-lg truncate">{user?.name}</h2>
            <p className="text-white/40 text-sm flex items-center gap-1.5 truncate">
              <Mail size={12} /> {user?.email}
            </p>
          </div>
          <button
            className="feature-pill gap-2 text-red-400 border-red-500/20 hover:bg-red-500/10 transition-colors cursor-pointer"
            onClick={LogoutUser}
          >
            <LogOut size={12} /> Sign out
          </button>
        </div>

        <div
          className={`glass-card p-6 flex items-center gap-4 ${
            isPro ? "border-emerald-500/25" : "border-white/8"
          }`}
        >
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
              isPro ? "bg-emerald-500/15" : "bg-white/5"
            }`}
          >
            {isPro ? (
              <Crown size={20} className="text-emerald-400" />
            ) : (
              <Zap size={20} className="text-white/40" />
            )}
          </div>
          <div className="flex-1">
            <p className="font-semibold">{isPro ? "Pro Plan" : "Free Plan"}</p>
            {isPro ? (
              <p className="text-white/40 text-sm flex items-center gap-1.5 mt-0.5">
                <Calendar size={12} /> Expires{" "}
                {new Date(user!.subscription!).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            ) : (
              <p className="text-white/40 text-sm mt-0.5">
                {freeLeft} of 3 free request remaining
              </p>
            )}
          </div>
          {!isPro && (
            <Link
              to="/plans"
              className="btn-primary text-xs font-semibold px-4 py-2 rounded-lg whitespace-nowrap"
            >
              Upgrade
            </Link>
          )}
        </div>

        {!isPro && (
          <div className="glass-card p-6 flex flex-col gap-3">
            <div className="flex justify-between text-sm">
              <span className="text-white/50">Free requests used</span>
              <span className="text-white/70 font-medium">
                {user?.freeRequestsUsed ?? 0}/3
              </span>
            </div>
            <div className="w-full h-1.5 bg-white/8 rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(
                    100,
                    ((user?.freeRequestsUsed ?? 0) / 3) * 100
                  )}%`,
                }}
              />
            </div>
            {freeLeft === 0 && (
              <p className="text-xs text-amber-400/80">
                You have used all free requests. Upgrade to continue
              </p>
            )}
          </div>
        )}

        <div className="glass-card p-6 flex flex-col gap-4">
          <p className="text-xs text-white/35 uppercase tracking-widest flex items-center gap-1.5">
            <FileText size={12} className="text-indigo-400" /> Master Profile &
            Default Resume
          </p>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-white/40">Display Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] text-white/40">Target Role</label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Frontend Engineer"
                className="input-field"
              />
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3 bg-white/4 border border-white/8 rounded-xl p-3.5">
            <div className="min-w-0">
              <p className="text-xs font-medium text-white/80 truncate">
                {user?.defaultResumeName
                  ? `Saved: ${user.defaultResumeName}`
                  : "No default resume saved"}
              </p>
              <p className="text-[11px] text-white/35">
                Reuse in Analyse, JobMatcher, CoverLetter & InterviewPrep in 1
                click
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => resumeRef.current?.click()}
                disabled={savingProfile}
                className="feature-pill gap-1.5 cursor-pointer hover:border-white/25 hover:text-white"
              >
                <Upload size={11} />{" "}
                {user?.defaultResumeName ? "Replace PDF" : "Upload PDF"}
              </button>
              {user?.defaultResumeName && (
                <button
                  type="button"
                  onClick={() =>
                    saveProfile({
                      defaultResumeName: "",
                      defaultResumeBase64: "",
                    })
                  }
                  aria-label="Remove saved resume"
                  className="p-1.5 rounded-full text-red-400/70 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
            <input
              type="file"
              ref={resumeRef}
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleMasterResumeUpload(f);
                e.target.value = "";
              }}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => saveProfile()}
              disabled={savingProfile}
              className="btn-primary px-4 py-2 rounded-lg text-xs flex items-center gap-1.5"
            >
              <Save size={12} />{" "}
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </div>

        <form
          onSubmit={handlePasswordSave}
          className="glass-card p-6 flex flex-col gap-3"
        >
          <p className="text-xs text-white/35 uppercase tracking-widest flex items-center gap-1.5">
            <KeyRound size={12} className="text-amber-400" />
            {hasPassword ? "Change Password" : "Set a Password for Email Login"}
          </p>
          {hasPassword && (
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="input-field"
            />
          )}
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (min 6 characters)"
            className="input-field"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingPassword}
              className="feature-pill gap-1.5 px-4 py-2 cursor-pointer hover:border-white/25 hover:text-white"
            >
              {savingPassword
                ? "Updating..."
                : hasPassword
                ? "Update Password"
                : "Set Password"}
            </button>
          </div>
        </form>

        <Link
          to="/history"
          className="glass-card p-5 flex items-center justify-between hover:border-white/20 transition-colors"
        >
          <div className="flex items-center gap-3">
            <History size={18} className="text-indigo-400" />
            <div>
              <p className="text-sm font-semibold">Saved AI History</p>
              <p className="text-xs text-white/40">
                View and export past analyses, resumes, and cover letters
              </p>
            </div>
          </div>
          <span className="text-xs text-indigo-300">Open →</span>
        </Link>

        {shares.length > 0 && (
          <div className="glass-card p-6 flex flex-col gap-3">
            <p className="text-xs text-white/35 uppercase tracking-widest flex items-center gap-1.5">
              <Share2 size={12} className="text-indigo-400" /> My Shared Resume
              Links
            </p>
            <div className="flex flex-col gap-2">
              {shares.map((s) => {
                const url = `${window.location.origin}/r/${s.shareId}`;
                return (
                  <div
                    key={s.shareId}
                    className="flex items-center justify-between gap-2 bg-white/4 rounded-xl px-4 py-3 border border-white/6 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white/85 truncate">
                        {s.name} ({s.template})
                      </p>
                      <p className="text-white/40 flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1">
                          <Eye size={11} /> {s.views} views
                        </span>
                        <span>• /r/{s.shareId}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(url);
                          toast.success("Copied!");
                        }}
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white cursor-pointer"
                        title="Copy link"
                      >
                        <Copy size={12} />
                      </button>
                      <Link
                        to={`/r/${s.shareId}`}
                        target="_blank"
                        className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
                        title="Open public view"
                      >
                        <ExternalLink size={12} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => revokeShare(s.shareId)}
                        className="p-1.5 rounded-lg text-red-400/70 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        title="Revoke link"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {payments.length > 0 && (
          <div className="glass-card p-6 flex flex-col gap-3">
            <p className="text-xs text-white/35 uppercase tracking-widest flex items-center gap-1.5">
              <Receipt size={12} className="text-emerald-400" /> Billing History
            </p>
            <div className="flex flex-col gap-2">
              {payments.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between text-xs bg-white/4 rounded-xl px-4 py-3 border border-white/6"
                >
                  <div>
                    <p className="text-white/80 font-medium">
                      Pro {p.durationMonths === 1 ? "Monthly" : "6-Month"} (₹
                      {(p.amount / 100).toLocaleString("en-IN")})
                    </p>
                    <p className="text-white/35 mt-0.5">
                      {new Date(p.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      • {p.orderId}
                    </p>
                  </div>
                  <span
                    className={`uppercase font-bold tracking-wider ${
                      p.status === "paid"
                        ? "text-emerald-400"
                        : p.status === "failed"
                        ? "text-red-400"
                        : "text-amber-400"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Account;
