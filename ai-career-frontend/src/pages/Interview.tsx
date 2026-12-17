import { useEffect, useRef, useState } from "react";
import { useAppData } from "../context/AppContext";
import {
  AiErrorBanner,
  AiPageHeader,
  MasterResumeButton,
} from "../components/AiHelpers";
import { DonutChart, VerticalBarChart } from "../components/Charts";
import type { AnswerFeedback, InterviewData, Question } from "../types";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Download,
  FileText,
  Lightbulb,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Upload,
  Users,
  Volume2,
} from "lucide-react";
import { server } from "../main";
import axios from "axios";
import {
  downloadInterview,
  getErrorMessage,
  scoreColor,
  toBase64,
} from "../utils";

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult:
    | ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function QCard({
  q,
  role,
  onScored,
}: {
  q: Question;
  role: string;
  onScored: (questionId: number, score: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState("");
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [listening, setListening] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const supportsSpeech = Boolean(getSpeechRecognitionCtor());

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  function toggleTimer() {
    if (timerRunning) {
      setTimerRunning(false);
    } else {
      if (secondsLeft === 0) setSecondsLeft(120);
      setTimerRunning(true);
    }
  }

  function speakQuestion() {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(q.question);
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
  }

  function toggleMic() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.continuous = true;
    rec.onresult = (event) => {
      const transcripts: string[] = [];
      for (let i = 0; i < event.results.length; i += 1) {
        const item = event.results[i]?.[0]?.transcript;
        if (item) transcripts.push(item);
      }
      if (transcripts.length) {
        setAnswer(transcripts.join(" "));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  async function evaluateAnswer() {
    if (!answer.trim()) {
      setEvalError("Write or speak your practice answer first.");
      return;
    }

    setTimerRunning(false);
    setEvalError("");
    setEvaluating(true);
    try {
      const { data } = await axios.post(
        `${server}/api/ai/interview-evaluate`,
        {
          question: q.question,
          hint: q.hint,
          answer: answer.trim(),
          role,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      setFeedback(data);
      if (typeof data?.score === "number") {
        onScored(q.id, data.score);
      }
    } catch (err: unknown) {
      setEvalError(
        getErrorMessage(err, "Unable to evaluate answer right now.")
      );
    } finally {
      setEvaluating(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(1, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="glass-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-start justify-between gap-4 py-4 px-5 text-left hover:bg-white/2 transition-colors cursor-pointer"
      >
        <div className="flex gap-3 items-start">
          <span className="text-xs font-bold text-indigo-400 mt-0.5">
            Q{q.id}
          </span>
          <div>
            <p className="text-sm text-white/80 leading-relaxed">
              {q.question}
            </p>
            <span className="text-[10px] text-white/25 uppercase tracking-widest mt-1 block">
              {q.category}
            </span>
          </div>
        </div>
        {open ? (
          <ChevronUp size={14} className="text-white/30 shrink-0 mt-1" />
        ) : (
          <ChevronDown size={14} className="text-white/30 shrink-0 mt-1" />
        )}
      </button>

      {open && (
        <div className="px-5 pb-5 border-t border-white/6 pt-4 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-2 flex-1">
              <Lightbulb size={13} className="text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-white/50 leading-relaxed">{q.hint}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTimer}
                className={`feature-pill gap-1.5 cursor-pointer ${
                  secondsLeft === 0
                    ? "border-red-400/50 text-red-300"
                    : timerRunning
                    ? "border-amber-400/50 text-amber-300"
                    : "hover:border-white/25 hover:text-white"
                }`}
              >
                <Clock size={11} />
                {timerRunning ? `Pause ${mm}:${ss}` : `Timer ${mm}:${ss}`}
              </button>
              {"speechSynthesis" in window && (
                <button
                  type="button"
                  onClick={speakQuestion}
                  className="feature-pill gap-1.5 cursor-pointer hover:border-white/25 hover:text-white shrink-0"
                >
                  <Volume2 size={11} className="text-indigo-400" /> Read Aloud
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-[11px] text-white/35 uppercase tracking-widest">
                Practice Your Answer (Free AI Feedback)
              </label>
              {supportsSpeech && (
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`feature-pill gap-1.5 cursor-pointer ${
                    listening
                      ? "border-red-400/50 text-red-300"
                      : "hover:border-white/25 hover:text-white"
                  }`}
                >
                  {listening ? <MicOff size={11} /> : <Mic size={11} />}
                  {listening ? "Stop Mic" : "Speak Answer"}
                </button>
              )}
            </div>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={3}
              placeholder="Type or dictate your response here to get AI scoring and a model answer..."
              className="input-field resize-y"
            />
            {evalError && (
              <p className="text-red-400 text-xs flex items-center gap-1">
                <AlertCircle size={12} /> {evalError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={evaluateAnswer}
                disabled={evaluating}
                className="btn-primary px-4 py-2 rounded-lg text-xs flex items-center gap-1.5"
              >
                {evaluating ? (
                  <>
                    <Loader2 size={13} className="animate-spin" /> Evaluating...
                  </>
                ) : (
                  <>
                    <Send size={12} /> Get AI Feedback
                  </>
                )}
              </button>
            </div>
          </div>

          {feedback && (
            <div className="bg-white/4 border border-white/10 rounded-xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white/75 flex items-center gap-1.5">
                  <Sparkles size={13} className="text-indigo-400" />
                  {feedback.verdict}
                </span>
                <span
                  className={`text-lg font-black ${scoreColor(feedback.score)}`}
                >
                  {feedback.score}/100
                </span>
              </div>

              {feedback.strengths?.length > 0 && (
                <div className="flex flex-col gap-1">
                  <p className="text-[11px] text-emerald-400/80 uppercase tracking-wider">
                    What worked
                  </p>
                  {feedback.strengths.map((s, i) => (
                    <p
                      key={i}
                      className="text-xs text-white/60 flex items-start gap-1.5"
                    >
                      <CheckCircle2
                        size={12}
                        className="text-emerald-400 shrink-0 mt-0.5"
                      />
                      {s}
                    </p>
                  ))}
                </div>
              )}

              {feedback.improvements?.length > 0 && (
                <div className="flex flex-col gap-1">
                  <p className="text-[11px] text-amber-400/80 uppercase tracking-wider">
                    How to improve
                  </p>
                  {feedback.improvements.map((imp, i) => (
                    <p key={i} className="text-xs text-white/60">
                      • {imp}
                    </p>
                  ))}
                </div>
              )}

              {feedback.sampleAnswer && (
                <div className="bg-black/20 rounded-lg p-3 border border-white/6">
                  <p className="text-[11px] text-indigo-300 uppercase tracking-wider mb-1">
                    Model Answer
                  </p>
                  <p className="text-xs text-white/70 leading-relaxed">
                    {feedback.sampleAnswer}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const InterviewPrep = () => {
  const { user, refreshUser } = useAppData();
  const [mode, setMode] = useState<"manual" | "resume">("manual");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const [round, setRound] = useState<"hr" | "technical">("hr");

  const [skills, setSkills] = useState<string>("");
  const [experience, setExp] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [savedPdfBase64, setSavedPdfBase64] = useState("");
  const [result, setResult] = useState<InterviewData | null>(null);
  const [scores, setScores] = useState<Record<number, number>>({});

  function handleFileChange(f: File) {
    if (f.type !== "application/pdf")
      return setError("Please upload a pdf file.");
    if (f.size > 5 * 1024 * 1024)
      return setError("File size should be less than 5MB.");

    setError("");
    setFile(f);
    setSavedPdfBase64("");
  }

  async function handleSubmit() {
    setError("");
    setResult(null);
    setScores({});

    if (mode === "manual" && (!skills.length || !experience.trim())) {
      return setError("Please add at least one skill and your experience.");
    }
    if (mode === "resume" && !file && !savedPdfBase64) {
      return setError("Please upload your resume pdf.");
    }

    setLoading(true);
    try {
      const payload: {
        mode: "manual" | "resume";
        round: "hr" | "technical";
        skills?: string;
        experience?: string;
        pdfBase64?: string;
      } = { mode, round };
      if (mode === "manual") {
        payload.skills = skills;
        payload.experience = experience;
      } else {
        payload.pdfBase64 = savedPdfBase64 || (await toBase64(file!));
      }

      const { data } = await axios.post(`${server}/api/ai/interview`, payload, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setResult(data);
      refreshUser();
    } catch (error: unknown) {
      setError(getErrorMessage(error, "Failed to generate questions."));
    } finally {
      setLoading(false);
    }
  }

  const scoreValues = Object.values(scores);
  const avgScore = scoreValues.length
    ? Math.round(
        scoreValues.reduce((sum, n) => sum + n, 0) / scoreValues.length
      )
    : null;

  return (
    <div className="flex-1 pt-24 px-4 md:px-8 pb-12">
      <div className="max-w-3xl mx-auto flex flex-col gap-4">
        <AiPageHeader
          icon={MessageSquare}
          iconColor="text-amber-400"
          title="Interactive Mock Interview Prep"
          subtitle="Generate role-specific HR or Technical questions, practice with a 2-minute timer & voice mic, and get AI scoring."
        />

        <div className="glass-card p-1.5 flex gap-1.5">
          {(["manual", "resume"] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setResult(null);
                setError("");
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 capitalize ${
                mode === m ? "btn-primary" : "text-white/40 hover:text-white/70"
              }`}
            >
              {m === "manual" ? "Enter Skills Manually" : "Upload Resume"}
            </button>
          ))}
        </div>

        <div className="glass-card p-1.5 flex gap-1.5">
          {(
            [
              { key: "hr", label: "HR Round", Icon: Users },
              { key: "technical", label: "Technical Round", Icon: Code2 },
            ] as const
          ).map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => {
                setRound(key);
                setResult(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-200 ${
                round === key
                  ? "btn-primary"
                  : "text-white/40 hover:text-white/70"
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {mode === "manual" && (
          <div className="glass-card p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-xs text-white/30 uppercase tracking-widest">
                Your Skills
              </label>
              <input
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g. React, Python, SQL..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-indigo-500/50 transition-colors"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs text-white/30 uppercase tracking-widest">
                Experience & Background
              </label>
              <textarea
                value={experience}
                onChange={(e) => setExp(e.target.value)}
                rows={4}
                placeholder="e.g. 2 Years of frontend development, worked on e-commerce projects, familiar with agile teams..."
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-indigo-500/50 transition-colors"
              />
            </div>
          </div>
        )}

        {mode === "resume" && (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files[0];
              if (f) handleFileChange(f);
            }}
            onClick={() => fileRef.current?.click()}
            className="glass-card border-dashed border-white/15 flex flex-col items-center justify-center gap-3 py-10 cursor-pointer hover:border-indigo-500/40 hover:bg-white/2 transition-all duration-300 group"
          >
            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 border-dashed border-indigo-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
              {file ? (
                <FileText size={22} className="text-emerald-400" />
              ) : (
                <Upload size={32} className="text-indigo-400" />
              )}
            </div>
            <div className="text-center">
              <p className="font-semibold text-white/80">
                {file
                  ? file.name
                  : savedPdfBase64
                  ? `Using Master Resume: ${user?.defaultResumeName || "PDF"}`
                  : "Drop your resume here"}
              </p>
              <p className="text-white/35 text-sm mt-0.5">
                or click to browse • PDF only • max 5MB
              </p>
              <div className="mt-2 flex justify-center">
                <MasterResumeButton
                  hasMasterResume={user?.hasMasterResume}
                  resumeName={user?.defaultResumeName}
                  onLoaded={({ defaultResumeBase64 }) => {
                    setFile(null);
                    setSavedPdfBase64(defaultResumeBase64);
                    setError("");
                  }}
                />
              </div>
            </div>
            <input
              type="file"
              ref={fileRef}
              accept=".pdf"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChange(f);
                e.target.value = "";
              }}
            />
          </div>
        )}

        <AiErrorBanner error={error} />

        {!loading && (
          <button
            onClick={handleSubmit}
            className="btn-primary py-3.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Code2 size={16} /> Get Interview Questions
          </button>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 size={36} className="text-indigo-400 animate-spin" />
            <p className="text-white/40 text-sm">
              Getting Interview Questions...
            </p>
          </div>
        )}

        {result && !loading && (
          <div className="flex flex-col gap-4">
            <div className="glass-card p-5 flex items-center justify-between flex-wrap gap-3">
              <div>
                <p className="font-semibold text-white">{result.role}</p>
                <p className="text-white/40 text-sm mt-0.5">
                  {result.round === "hr" ? "HR Round" : "Technical Round"} •{" "}
                  {result.questions.length} questions • Click any question to
                  practice
                </p>
              </div>
              <div className="flex items-center gap-2">
                {avgScore !== null && (
                  <span className={`feature-pill font-bold ${scoreColor(avgScore)}`}>
                    Avg Practice: {avgScore}/100 ({scoreValues.length})
                  </span>
                )}
                <button
                  onClick={() => downloadInterview(result)}
                  className="feature-pill gap-2 cursor-pointer hover:border-white/20 transition-colors"
                >
                  <Download size={11} /> Download PDF
                </button>
              </div>
            </div>

            {scoreValues.length > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                <div className="glass-card p-5 flex flex-col gap-3">
                  <p className="text-xs text-white/40 uppercase tracking-widest">
                    Question Ratings Bar Graph
                  </p>
                  <VerticalBarChart
                    bars={Object.entries(scores).map(([id, val]) => ({
                      label: `Q${id}`,
                      value: val,
                      max: 100,
                      color:
                        val >= 80
                          ? "linear-gradient(180deg, #10b981 0%, #34d399 100%)"
                          : val >= 60
                          ? "linear-gradient(180deg, #6366f1 0%, #818cf8 100%)"
                          : "linear-gradient(180deg, #f59e0b 0%, #fbbf24 100%)",
                    }))}
                  />
                </div>
                <div className="glass-card p-5 flex flex-col gap-3">
                  <p className="text-xs text-white/40 uppercase tracking-widest">
                    Session Progress Pie
                  </p>
                  <DonutChart
                    centerValue={`${avgScore}%`}
                    centerSubLabel="Avg Rating"
                    size={148}
                    segments={[
                      {
                        label: "Strong (>=75)",
                        value: scoreValues.filter((s) => s >= 75).length,
                        color: "#34d399",
                      },
                      {
                        label: "Needs Polish (<75)",
                        value: scoreValues.filter((s) => s < 75).length,
                        color: "#f59e0b",
                      },
                      {
                        label: "Remaining Questions",
                        value: Math.max(
                          0,
                          result.questions.length - scoreValues.length
                        ),
                        color: "#475569",
                      },
                    ]}
                  />
                </div>
              </div>
            )}

            {result.questions.map((q) => (
              <QCard
                key={q.id}
                q={q}
                role={result.role}
                onScored={(id, s) =>
                  setScores((prev) => ({ ...prev, [id]: s }))
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default InterviewPrep;
