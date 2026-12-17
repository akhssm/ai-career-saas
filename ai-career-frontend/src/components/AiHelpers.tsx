import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertCircle,
  Crown,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { server } from "../main";
import { fetchMasterResumeBase64, getErrorMessage } from "../utils";

export function AiPageHeader({
  icon: Icon,
  iconColor = "text-indigo-400",
  title,
  subtitle,
}: {
  icon: LucideIcon;
  iconColor?: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <Icon size={20} className={iconColor} />
        {title}
      </h1>
      <p className="text-white/40 text-sm">{subtitle}</p>
    </div>
  );
}

export function AiErrorBanner({ error }: { error: string }) {
  if (!error) return null;
  const needsUpgrade = error.toLowerCase().includes("upgrade");

  return (
    <div className="flex items-center justify-between flex-wrap gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">
      <span className="flex items-center gap-1.5">
        <AlertCircle size={14} className="shrink-0" /> {error}
      </span>
      {needsUpgrade && (
        <Link
          to="/plans"
          className="btn-primary px-3 py-1 rounded-full text-xs flex items-center gap-1 shrink-0"
        >
          <Crown size={11} /> Upgrade to Pro →
        </Link>
      )}
    </div>
  );
}

export function MasterResumeButton({
  hasMasterResume,
  resumeName,
  onLoaded,
}: {
  hasMasterResume?: boolean;
  resumeName?: string;
  onLoaded: (payload: {
    defaultResumeName: string;
    defaultResumeBase64: string;
  }) => void;
}) {
  const [fetching, setFetching] = useState(false);

  if (!hasMasterResume) return null;

  async function handleClick(e: React.MouseEvent) {
    e.stopPropagation();
    setFetching(true);
    try {
      const data = await fetchMasterResumeBase64(server);
      onLoaded(data);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, "Could not load saved master resume"));
    } finally {
      setFetching(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={fetching}
      className="btn-primary px-3.5 py-1.5 rounded-full text-xs flex items-center gap-1.5"
    >
      {fetching && <Loader2 size={11} className="animate-spin" />}
      Use Saved Master Resume ({resumeName || "PDF"})
    </button>
  );
}
