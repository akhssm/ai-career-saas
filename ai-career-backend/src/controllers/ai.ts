import { GoogleGenAI } from "@google/genai";
import axios from "axios";
import dotenv from "dotenv";
import { Response } from "express";
import TryCatch from "../middlewares/trycatch.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import User from "../models/User.js";
import History, { HistoryType } from "../models/History.js";
import PreferencePair from "../models/PreferencePair.js";
import {
  callMlBenchmarks,
  callMlScoreBullet,
  callMlScoreResume,
  callMlVerifyGrounding,
} from "../utils/mlClient.js";
import {
  buildResumePrompt,
  coverLetterPrompt,
  evaluateInterviewAnswerPrompt,
  generateInterviewPrompt,
  JobMatcherPrompt,
  linkedinOptimizerPrompt,
  offerNegotiationPrompt,
  ResumeAnalyserPrompt,
  skillRoadmapPrompt,
  tailorDiffPrompt,
  xyzBulletPrompt,
} from "../config/prompt.js";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY_GEMINI! });
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

function pdfInlinePart(pdfBase64: string) {
  return {
    inlineData: {
      mimeType: "application/pdf",
      data: pdfBase64.replace(/^data:application\/pdf;base64,/, ""),
    },
  };
}

/**
 * Shared Gemini JSON request runner that checks user quota, invokes Gemini,
 * parses JSON safely, updates free-tier usage, and persists history.
 */
async function runGeminiJsonRequest(params: {
  req: AuthenticatedRequest;
  res: Response;
  parts: any[];
  consumeQuota?: boolean;
  enrich?: (json: any) => Promise<any>;
  history?: {
    type: HistoryType;
    title: string;
    meta?: Record<string, any>;
  };
}) {
  const { req, res, parts, consumeQuota = true, enrich, history } = params;

  const user = await User.findById(req.user?._id);
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (consumeQuota && !user.canMakeRequest()) {
    return res.status(403).json({
      message: "Upgrade Your plan to continue",
    });
  }

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [{ role: "user", parts }],
  });

  const rawText = response.text?.replace(/```json|```/g, "").trim();
  if (!rawText) {
    return res.status(500).json({ message: "Ai returned empty response" });
  }

  let jsonResponse: any;
  try {
    jsonResponse = JSON.parse(rawText);
  } catch {
    return res.status(500).json({
      message: "Ai returned invailed Json",
      rawResponse: response.text,
    });
  }

  if (consumeQuota && !user.hasProAcess()) {
    user.freeRequestsUsed += 1;
    await user.save();
  }

  if (enrich) {
    try {
      jsonResponse = await enrich(jsonResponse);
    } catch {
      // Keep LLM output intact if optional enrichment fails
    }
  }

  if (history) {
    try {
      await History.create({
        userId: user._id,
        type: history.type,
        title: history.title,
        meta: history.meta || {},
        result: jsonResponse,
      });
    } catch (err: any) {
      console.error("Failed to save history:", err?.message);
    }
  }

  return res.json(jsonResponse);
}

export const analyseResume = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const { pdfBase64, jobDescription, fileName } = req.body;
    if (!pdfBase64) {
      return res.status(400).json({ message: "PDF data is required" });
    }

    const title = fileName
      ? `Resume Analysis · ${fileName}`
      : jobDescription?.trim()
      ? "ATS + JD Match Analysis"
      : "Resume ATS Analysis";

    const mlPromise = callMlScoreResume(pdfBase64, jobDescription);

    await runGeminiJsonRequest({
      req,
      res,
      parts: [
        { text: ResumeAnalyserPrompt(jobDescription) },
        pdfInlinePart(pdfBase64),
      ],
      enrich: async (json) => {
        const mlInsights = await mlPromise;
        return mlInsights ? { ...json, mlInsights } : json;
      },
      history: {
        type: "analyse",
        title,
        meta: { hasJobDescription: Boolean(jobDescription?.trim()) },
      },
    });
  }
);

export const jobMatcher = TryCatch(async (req: AuthenticatedRequest, res) => {
  const { mode, skills, experience, pdfBase64 } = req.body;

  if (!mode) return res.status(400).json({ message: "Mode is required" });
  if (mode === "manual" && (!skills?.length || !experience?.trim())) {
    return res
      .status(400)
      .json({ message: "Skills and experience are required" });
  }
  if (mode === "resume" && !pdfBase64) {
    return res.status(400).json({ message: "PDF is required" });
  }

  const parts: any[] = [{ text: JobMatcherPrompt(mode, skills, experience) }];
  if (mode === "resume") {
    parts.push(pdfInlinePart(pdfBase64));
  }

  const title =
    mode === "manual" && skills?.length
      ? `Job Matches · ${skills.slice(0, 3).join(", ")}`
      : "Job Matches · From Resume";

  await runGeminiJsonRequest({
    req,
    res,
    parts,
    history: {
      type: "job-matcher",
      title,
      meta: { mode },
    },
  });
});

export const generateInterview = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const { mode, round, skills, experience, pdfBase64 } = req.body;

    if (!mode || !round) {
      return res.status(400).json({ message: "Mode and round are required" });
    }
    if (mode === "manual" && (!skills?.length || !experience?.trim())) {
      return res
        .status(400)
        .json({ message: "Skills and experience are required" });
    }
    if (mode === "resume" && !pdfBase64) {
      return res.status(400).json({ message: "PDF is required" });
    }

    const parts: any[] = [
      { text: generateInterviewPrompt(round, mode, skills, experience) },
    ];
    if (mode === "resume") {
      parts.push(pdfInlinePart(pdfBase64));
    }

    await runGeminiJsonRequest({
      req,
      res,
      parts,
      history: {
        type: "interview",
        title: `Interview Prep · ${
          round === "hr" ? "HR Round" : "Technical Round"
        }`,
        meta: { mode, round },
      },
    });
  }
);

export const buildResume = TryCatch(async (req: AuthenticatedRequest, res) => {
  const { mode, formData, pdfBase64, feedbackNotes } = req.body;

  if (!mode) return res.status(400).json({ message: "Mode is required" });
  if (mode === "manual" && !formData) {
    return res.status(400).json({ message: "form data is required" });
  }
  if (mode === "improve" && !pdfBase64) {
    return res.status(400).json({ message: "PDF is required" });
  }

  const parts: any[] = [
    { text: buildResumePrompt(mode, formData, feedbackNotes) },
  ];
  if (mode === "improve") {
    parts.push(pdfInlinePart(pdfBase64));
  }

  const title = feedbackNotes?.trim()
    ? "ATS-Fixed Resume"
    : mode === "manual" && formData?.name
    ? `Resume · ${formData.name}`
    : "Improved Resume";

  await runGeminiJsonRequest({
    req,
    res,
    parts,
    history: {
      type: "resume-build",
      title,
      meta: { mode, fromAnalysis: Boolean(feedbackNotes?.trim()) },
    },
  });
});

export const generateCoverLetter = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const {
      mode,
      targetRole,
      company,
      tone = "Professional",
      jobDescription,
      background,
      pdfBase64,
    } = req.body;

    if (!mode || !targetRole?.trim() || !company?.trim()) {
      return res
        .status(400)
        .json({ message: "Mode, target role, and company are required" });
    }
    if (mode === "manual" && !background?.trim()) {
      return res
        .status(400)
        .json({ message: "Candidate background is required" });
    }
    if (mode === "resume" && !pdfBase64) {
      return res.status(400).json({ message: "PDF is required" });
    }

    const parts: any[] = [
      {
        text: coverLetterPrompt({
          mode,
          targetRole: targetRole.trim(),
          company: company.trim(),
          tone,
          jobDescription,
          background,
        }),
      },
    ];

    if (mode === "resume") {
      parts.push(pdfInlinePart(pdfBase64));
    }

    await runGeminiJsonRequest({
      req,
      res,
      parts,
      history: {
        type: "cover-letter",
        title: `Cover Letter · ${targetRole.trim()} at ${company.trim()}`,
        meta: { targetRole: targetRole.trim(), company: company.trim(), tone },
      },
    });
  }
);

export const evaluateInterviewAnswer = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const { question, hint, answer, role } = req.body;
    if (!question?.trim() || !answer?.trim()) {
      return res
        .status(400)
        .json({ message: "Question and answer are required" });
    }

    await runGeminiJsonRequest({
      req,
      res,
      consumeQuota: false,
      parts: [
        {
          text: evaluateInterviewAnswerPrompt({
            question: question.trim(),
            hint,
            answer: answer.trim(),
            role,
          }),
        },
      ],
    });
  }
);

export const optimizeLinkedin = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const {
      mode = "manual",
      targetRole = "",
      headline = "",
      about = "",
      company = "",
      pdfBase64,
    } = req.body;

    if (!String(targetRole).trim()) {
      return res.status(400).json({ message: "Target role is required" });
    }
    if (mode === "manual" && !String(headline).trim() && !String(about).trim()) {
      return res.status(400).json({
        message: "Provide your current headline or About section",
      });
    }
    if (mode === "resume" && !pdfBase64) {
      return res.status(400).json({ message: "PDF is required" });
    }

    const parts: any[] = [
      {
        text: linkedinOptimizerPrompt({
          mode,
          targetRole: String(targetRole).trim(),
          headline,
          about,
          company,
        }),
      },
    ];
    if (mode === "resume") {
      parts.push(pdfInlinePart(pdfBase64));
    }

    await runGeminiJsonRequest({
      req,
      res,
      parts,
      history: {
        type: "linkedin",
        title: `LinkedIn & Outreach · ${String(targetRole).trim()}`,
        meta: { mode, targetRole: String(targetRole).trim() },
      },
    });
  }
);

export const generateSkillRoadmap = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const { skill = "", targetRole = "" } = req.body;
    if (!String(skill).trim()) {
      return res.status(400).json({ message: "Skill is required" });
    }

    await runGeminiJsonRequest({
      req,
      res,
      parts: [
        {
          text: skillRoadmapPrompt(
            String(skill).trim(),
            String(targetRole || "").trim()
          ),
        },
      ],
      history: {
        type: "roadmap",
        title: `7-Day Roadmap · ${String(skill).trim()}`,
        meta: { skill: String(skill).trim(), targetRole },
      },
    });
  }
);

export const fetchLiveJobs = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const query = String(req.query.query || "").trim();
    if (!query) {
      return res.json({ jobs: [] });
    }

    try {
      const { data } = await axios.get("https://remotive.com/api/remote-jobs", {
        params: { search: query, limit: 6 },
        timeout: 6000,
      });

      const jobs = Array.isArray(data?.jobs)
        ? data.jobs.slice(0, 6).map((j: any) => ({
            id: j.id,
            title: j.title,
            company: j.company_name,
            location: j.candidate_required_location || "Remote",
            type: j.job_type || "Full-time",
            salary: j.salary || "",
            url: j.url,
            publishedAt: j.publication_date,
          }))
        : [];

      res.json({ jobs });
    } catch {
      res.json({ jobs: [] });
    }
  }
);

export const coachXyzBullet = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const {
      originalBullet = "",
      metricOutcome = "",
      engineeringAction = "",
      targetRole = "",
    } = req.body;

    if (
      !String(originalBullet).trim() ||
      !String(metricOutcome).trim() ||
      !String(engineeringAction).trim()
    ) {
      return res.status(400).json({
        message: "Original bullet, metric outcome, and action details are required",
      });
    }

    await runGeminiJsonRequest({
      req,
      res,
      consumeQuota: false,
      enrich: async (json) => {
        const rewrite = String(json?.xyzBullet || "");
        const [groundingAudit, mlBulletScore] = await Promise.all([
          callMlVerifyGrounding(rewrite, [
            String(originalBullet),
            String(metricOutcome),
            String(engineeringAction),
          ]),
          rewrite ? callMlScoreBullet(rewrite) : Promise.resolve(null),
        ]);
        return {
          ...json,
          ...(groundingAudit ? { groundingAudit } : {}),
          ...(mlBulletScore ? { mlBulletScore } : {}),
        };
      },
      parts: [
        {
          text: xyzBulletPrompt({
            originalBullet: String(originalBullet).trim(),
            metricOutcome: String(metricOutcome).trim(),
            engineeringAction: String(engineeringAction).trim(),
            targetRole: String(targetRole || "").trim(),
          }),
        },
      ],
    });
  }
);

export const tailorResumeDiff = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const { resumeData, jobDescription = "" } = req.body;

    if (!resumeData || !String(jobDescription).trim()) {
      return res.status(400).json({
        message: "Resume data and job description are required",
      });
    }

    await runGeminiJsonRequest({
      req,
      res,
      parts: [
        {
          text: tailorDiffPrompt({
            resumeData,
            jobDescription: String(jobDescription).trim(),
          }),
        },
      ],
    });
  }
);

export const generateOfferNegotiation = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const {
      role = "",
      company = "",
      currentSalary = "",
      market = "india",
      notes = "",
    } = req.body;

    if (!String(role).trim() || !String(company).trim()) {
      return res.status(400).json({
        message: "Role and company are required",
      });
    }

    await runGeminiJsonRequest({
      req,
      res,
      parts: [
        {
          text: offerNegotiationPrompt({
            role: String(role).trim(),
            company: String(company).trim(),
            currentSalary: String(currentSalary || "").trim(),
            market: market === "global" ? "global" : "india",
            notes: String(notes || "").trim(),
          }),
        },
      ],
    });
  }
);

export const scoreBulletMl = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const bullet = String(req.body?.bullet || "").trim();
    if (!bullet || bullet.length < 3) {
      return res.status(400).json({ message: "Bullet text is required" });
    }
    const result = await callMlScoreBullet(bullet);
    if (!result) {
      return res.status(503).json({
        message: "ML scoring service unavailable",
      });
    }
    return res.json(result);
  }
);

export const logPreferenceFeedback = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const { pairs = [], jobDescriptionSnippet = "" } = req.body as {
      pairs?: Array<{
        sectionLabel: string;
        beforeText: string;
        afterText: string;
        accepted: boolean;
      }>;
      jobDescriptionSnippet?: string;
    };

    if (!Array.isArray(pairs) || pairs.length === 0) {
      return res.status(400).json({ message: "Preference pairs are required" });
    }

    const docs = pairs
      .slice(0, 12)
      .filter((p) => p.beforeText && p.afterText)
      .map((p) => ({
        userId,
        sectionLabel: String(p.sectionLabel || "Resume"),
        beforeText: String(p.beforeText),
        afterText: String(p.afterText),
        accepted: Boolean(p.accepted),
        jobDescriptionSnippet: String(jobDescriptionSnippet || "").slice(0, 400),
      }));

    if (docs.length > 0) {
      await PreferencePair.insertMany(docs);
    }

    return res.status(201).json({ logged: docs.length });
  }
);

export const getMlBenchmarks = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    const [mlReport, totalPairs, acceptedPairs] = await Promise.all([
      callMlBenchmarks(),
      PreferencePair.countDocuments(userId ? { userId } : {}),
      PreferencePair.countDocuments(
        userId ? { userId, accepted: true } : { accepted: true }
      ),
    ]);

    return res.json({
      mlServiceOnline: Boolean(mlReport),
      benchmark: mlReport,
      dpoTelemetry: {
        loggedPairs: totalPairs,
        acceptedPairs,
        acceptanceRate:
          totalPairs > 0 ? Math.round((acceptedPairs / totalPairs) * 100) : 0,
      },
    });
  }
);
