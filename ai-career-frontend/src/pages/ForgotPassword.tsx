import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { ArrowLeft, KeyRound, Loader2, Lock, Mail } from "lucide-react";
import { server } from "../main";
import { getErrorMessage } from "../utils";

const ForgotPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get("token") || "";
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      toast.error("Please enter your email");
      return;
    }

    setLoading(true);
    setResetUrl("");
    try {
      const { data } = await axios.post(`${server}/api/user/forgot-password`, {
        email: email.trim(),
      });
      toast.success(data.message || "Reset instructions ready");
      if (data.resetUrl) {
        setResetUrl(data.resetUrl);
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not request password reset"));
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmReset(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post(`${server}/api/user/reset-password`, {
        token: tokenFromUrl,
        newPassword,
      });
      toast.success(data.message || "Password reset successful");
      navigate("/login");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not reset password"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4 pt-24 pb-12">
      <div className="glass-card w-full max-w-md p-7 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 flex items-center justify-center">
            <KeyRound size={18} className="text-indigo-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold">
              {tokenFromUrl ? "Set New Password" : "Forgot Password"}
            </h1>
            <p className="text-xs text-white/45">
              {tokenFromUrl
                ? "Enter a new password for your CareerAI account"
                : "Enter your email to get a password reset link"}
            </p>
          </div>
        </div>

        {tokenFromUrl ? (
          <form onSubmit={handleConfirmReset} className="flex flex-col gap-3">
            <div className="relative">
              <Lock
                size={14}
                className="text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 6 characters)"
                className="input-field pl-10"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              Reset Password
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequestReset} className="flex flex-col gap-3">
            <div className="relative">
              <Mail
                size={14}
                className="text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your account email"
                className="input-field pl-10"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary py-2.5 rounded-xl text-sm flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              Send Reset Link
            </button>
          </form>
        )}

        {resetUrl && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs flex flex-col gap-1.5">
            <span className="text-emerald-300 font-semibold">
              Reset link generated:
            </span>
            <a
              href={resetUrl}
              className="text-indigo-300 underline break-all"
            >
              {resetUrl}
            </a>
          </div>
        )}

        <Link
          to="/login"
          className="text-xs text-white/45 hover:text-white flex items-center gap-1.5 justify-center"
        >
          <ArrowLeft size={12} /> Back to Sign In
        </Link>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
