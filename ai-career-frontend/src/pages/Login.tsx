import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { useGoogleLogin } from "@react-oauth/google";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from "lucide-react";
import { useAppData } from "../context/AppContext";
import { server } from "../main";
import type { User } from "../types";
import { features, getErrorMessage } from "../utils";

interface LoginProps {
  initialMode?: "login" | "signup";
}

const Login = ({ initialMode }: LoginProps) => {
  const location = useLocation();
  const [authMode, setAuthMode] = useState<"login" | "signup">(
    initialMode || (location.pathname === "/signup" ? "signup" : "login")
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const { setUser, setIsAuth } = useAppData();

  useEffect(() => {
    if (initialMode) {
      setAuthMode(initialMode);
    } else if (location.pathname === "/signup") {
      setAuthMode("signup");
    } else {
      setAuthMode("login");
    }
  }, [initialMode, location.pathname]);

  function finishLogin(data: { token: string; user: User; message?: string }) {
    localStorage.setItem("token", data.token);
    toast.success(data.message || "Welcome to CareerAI");
    setUser(data.user);
    setIsAuth(true);
    navigate("/dashboard");
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (authMode === "signup" && !name.trim()) {
      toast.error("Please enter your full name");
      return;
    }
    if (!email.trim() || !password) {
      toast.error("Email and password are required");
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        authMode === "signup" ? "/api/user/register" : "/api/user/login-email";
      const payload =
        authMode === "signup"
          ? { name: name.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const { data } = await axios.post(`${server}${endpoint}`, payload);
      finishLogin(data);
    } catch (error: unknown) {
      toast.error(
        getErrorMessage(
          error,
          authMode === "signup" ? "Could not create account" : "Login failed"
        )
      );
    } finally {
      setLoading(false);
    }
  }

  const handleGoogleLogin = async (authResult: { code?: string }) => {
    if (!authResult?.code) {
      toast.error("Google sign-in did not return an authorization code. Please try again.");
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const postCode = () =>
        axios.post(`${server}/api/user/login`, { code: authResult.code });

      let res;
      try {
        res = await postCode();
      } catch (firstErr: unknown) {
        // Retry once if request failed before reaching backend (e.g. cold start/restart)
        if (axios.isAxiosError(firstErr) && !firstErr.response) {
          await new Promise((r) => setTimeout(r, 1000));
          res = await postCode();
        } else {
          throw firstErr;
        }
      }
      finishLogin(res.data);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Problem while login"));
      setLoading(false);
    }
  };

  const googleLogin = useGoogleLogin({
    onSuccess: handleGoogleLogin,
    onError: () => {
      toast.error("Google popup blocked or cancelled. Please try again.");
      setLoading(false);
    },
    onNonOAuthError: () => {
      setLoading(false);
    },
    flow: "auth-code",
  });

  return (
    <div className="flex-1 flex items-center justify-center px-4 pt-20 pb-4 relative overflow-hidden">
      <div className="orb w-96 h-96 bg-indigo-500 -top-20 -left-20" />
      <div className="orb w-80 h-80 bg-emerald-500 bottom-10 right-0" />

      <div className="glass-card w-full max-w-3xl grid md:grid-cols-5 overflow-hidden z-10">
        {/* Left info panel on desktop */}
        <div className="hidden md:flex md:col-span-2 flex-col justify-between p-7 bg-white/3 border-r border-white/8">
          <div className="flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-indigo-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-indigo-500/30 text-2xl">
              📚
            </div>
            <h1 className="text-xl font-bold tracking-tight text-gradient">
              CareerAI
            </h1>
            <p className="text-white/45 text-xs leading-relaxed">
              Your AI-powered career co-pilot — build, analyse, track, and land
              your next role.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 my-4">
            {features.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2.5 text-xs text-white/65"
              >
                <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                <Icon size={13} className="text-indigo-400 shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-white/30">
            Free plan includes 3 AI requests.
          </p>
        </div>

        {/* Right auth panel */}
        <div className="md:col-span-3 p-6 md:p-7 flex flex-col gap-4 justify-center">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-white">
              {authMode === "signup" ? "Create Account" : "Sign In"}
            </h2>
            <span className="md:hidden text-xs font-bold text-gradient">
              CareerAI
            </span>
          </div>

          <div className="w-full bg-white/4 border border-white/8 p-1 rounded-xl flex gap-1">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                authMode === "login"
                  ? "btn-primary"
                  : "text-white/50 hover:text-white"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("signup")}
              className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                authMode === "signup"
                  ? "btn-primary"
                  : "text-white/50 hover:text-white"
              }`}
            >
              Create Account
            </button>
          </div>

          <button
            type="button"
            className="btn-google"
            onClick={() => googleLogin()}
            disabled={loading}
          >
            <img src="/google.svg" alt="" className="w-4 h-4" />
            {authMode === "signup"
              ? "Sign up with Google"
              : "Continue with Google"}
          </button>

          <div className="w-full flex items-center gap-3">
            <div className="divider-subtle flex-1" />
            <span className="text-[11px] text-white/30 uppercase tracking-widest">
              or with email
            </span>
            <div className="divider-subtle flex-1" />
          </div>

          <form
            onSubmit={handleEmailSubmit}
            className="w-full flex flex-col gap-2.5"
          >
            {authMode === "signup" && (
              <div className="relative">
                <UserIcon
                  size={14}
                  className="text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2"
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="input-field pl-10 py-2"
                  disabled={loading}
                />
              </div>
            )}

            <div className="relative">
              <Mail
                size={14}
                className="text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="input-field pl-10 py-2"
                disabled={loading}
              />
            </div>

            <div className="relative">
              <Lock
                size={14}
                className="text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2"
              />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  authMode === "signup"
                    ? "Password (min 6 characters)"
                    : "Password"
                }
                className="input-field pl-10 pr-10 py-2"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="text-white/35 hover:text-white/70 absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>

            {authMode === "login" && (
              <div className="flex justify-end -mt-1">
                <Link
                  to="/forgot-password"
                  className="text-[11px] text-indigo-300/80 hover:text-indigo-200"
                >
                  Forgot password?
                </Link>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 mt-0.5"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Please Wait...
                </>
              ) : authMode === "signup" ? (
                "Create Account"
              ) : (
                "Sign In"
              )}
            </button>
          </form>

          <div className="text-[11px] text-white/25 text-center leading-relaxed">
            By signing in you agree to our{" "}
            <Link
              to="/terms"
              className="underline underline-offset-2 hover:text-white/50 transition-colors"
            >
              Terms
            </Link>{" "}
            {"&"}{" "}
            <Link
              to="/privacy"
              className="underline underline-offset-2 hover:text-white/50 transition-colors"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
