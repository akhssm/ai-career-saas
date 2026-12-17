import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Loader2,
  Rocket,
  Sparkles,
} from "lucide-react";
import { useAppData } from "../context/AppContext";
import { server } from "../main";
import type { SkillRoadmapData } from "../types";
import { getErrorMessage } from "../utils";

const SkillRoadmapPage = () => {
  const { user } = useAppData();
  const [searchParams] = useSearchParams();
  const initialSkill = searchParams.get("skill") || "";

  const [skill, setSkill] = useState(initialSkill);
  const [targetRole, setTargetRole] = useState(user?.targetRole || "");
  const [result, setResult] = useState<SkillRoadmapData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialSkill) {
      setSkill(initialSkill);
    }
  }, [initialSkill]);

  async function handleGenerate(e?: React.FormEvent) {
    e?.preventDefault();
    if (!skill.trim()) {
      setError("Enter a skill to generate a 7-day learning roadmap.");
      return;
    }

    setError("");
    setLoading(true);
    setResult(null);
    try {
      const { data } = await axios.post(
        `${server}/api/ai/skill-roadmap`,
        {
          skill: skill.trim(),
          targetRole: targetRole.trim() || undefined,
        },
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );
      setResult(data);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to generate roadmap"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen size={20} className="text-emerald-400" />
            7-Day Skill Crash Roadmap
          </h1>
          <p className="text-white/40 text-sm">
            Turn any missing JD keyword into a focused 7-day study plan, mini
            project, and resume bullet.
          </p>
        </div>

        <form
          onSubmit={handleGenerate}
          className="glass-card p-6 flex flex-col gap-4"
        >
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              placeholder="Skill to learn (e.g. Docker, System Design, GraphQL)"
              className="input-field"
            />
            <input
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Target role (optional)"
              className="input-field"
            />
          </div>

          {error && (
            <p className="text-red-400 text-xs flex items-center gap-1.5">
              <AlertCircle size={13} /> {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary py-3 rounded-xl text-sm flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={15} className="animate-spin" /> Building
                Roadmap...
              </>
            ) : (
              <>
                <Sparkles size={15} /> Generate 7-Day Roadmap
              </>
            )}
          </button>
        </form>

        {result && !loading && (
          <div className="flex flex-col gap-4">
            <div className="glass-card p-6">
              <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                <h2 className="text-lg font-bold text-white">
                  {result.skill} · {result.targetRole}
                </h2>
                <span className="feature-pill text-emerald-300">
                  {result.estimatedHoursPerDay}/day
                </span>
              </div>
              <p className="text-sm text-white/60 leading-relaxed">
                {result.overview}
              </p>
            </div>

            {result.days?.map((d) => (
              <div key={d.day} className="glass-card p-5 flex flex-col gap-2.5">
                <p className="text-sm font-bold text-indigo-300">
                  Day {d.day}: {d.topic}
                </p>
                <div className="flex flex-col gap-1">
                  {d.tasks?.map((t, i) => (
                    <p
                      key={i}
                      className="text-xs text-white/65 flex items-start gap-2"
                    >
                      <CheckCircle2
                        size={12}
                        className="text-emerald-400 shrink-0 mt-0.5"
                      />
                      {t}
                    </p>
                  ))}
                </div>
                {d.practiceTask && (
                  <p className="text-xs text-amber-300/85 bg-white/4 rounded-lg px-3 py-2 mt-1">
                    Practice: {d.practiceTask}
                  </p>
                )}
              </div>
            ))}

            {result.miniProject && (
              <div className="glass-card p-6 border-emerald-500/25 flex flex-col gap-3">
                <p className="text-xs text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Rocket size={13} /> Resume-Ready Mini Project
                </p>
                <p className="font-bold text-white">
                  {result.miniProject.title}
                </p>
                <p className="text-xs text-white/65">
                  {result.miniProject.description}
                </p>
                <div className="bg-black/25 rounded-xl p-3 text-xs text-indigo-200 border border-white/8">
                  <span className="text-white/40 block mb-1">
                    Add this bullet to your resume:
                  </span>
                  • {result.miniProject.bulletForResume}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SkillRoadmapPage;
