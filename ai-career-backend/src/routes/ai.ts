import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import { createRateLimiter } from "../middlewares/rateLimit.js";
import {
  analyseResume,
  buildResume,
  coachXyzBullet,
  evaluateInterviewAnswer,
  fetchLiveJobs,
  generateCoverLetter,
  generateInterview,
  generateOfferNegotiation,
  generateSkillRoadmap,
  getMlBenchmarks,
  jobMatcher,
  logPreferenceFeedback,
  optimizeLinkedin,
  scoreBulletMl,
  tailorResumeDiff,
} from "../controllers/ai.js";

const router = express.Router();

const aiRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: "Too many AI requests. Please wait a minute and try again.",
});

router.use(aiRateLimit);

router.post("/analyse", isAuth, analyseResume);
router.post("/job-matcher", isAuth, jobMatcher);
router.post("/interview", isAuth, generateInterview);
router.post("/interview-evaluate", isAuth, evaluateInterviewAnswer);
router.post("/resume-build", isAuth, buildResume);
router.post("/cover-letter", isAuth, generateCoverLetter);
router.post("/linkedin-optimize", isAuth, optimizeLinkedin);
router.post("/skill-roadmap", isAuth, generateSkillRoadmap);
router.post("/xyz-bullet", isAuth, coachXyzBullet);
router.post("/tailor-diff", isAuth, tailorResumeDiff);
router.post("/offer-negotiation", isAuth, generateOfferNegotiation);
router.post("/score-bullet", isAuth, scoreBulletMl);
router.post("/preference-feedback", isAuth, logPreferenceFeedback);
router.get("/ml-benchmarks", isAuth, getMlBenchmarks);
router.get("/live-jobs", isAuth, fetchLiveJobs);

export default router;
