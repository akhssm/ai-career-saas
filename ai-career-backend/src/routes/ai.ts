import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import { createRateLimiter } from "../middlewares/rateLimit.js";
import {
  analyseResume,
  buildResume,
  evaluateInterviewAnswer,
  fetchLiveJobs,
  generateCoverLetter,
  generateInterview,
  generateSkillRoadmap,
  jobMatcher,
  optimizeLinkedin,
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
router.get("/live-jobs", isAuth, fetchLiveJobs);

export default router;
