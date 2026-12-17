import express from "express";
import {
  forgotPassword,
  getMasterResume,
  loginUser,
  loginWithEmail,
  myProfile,
  registerUser,
  resetPassword,
  updatePassword,
  updateProfile,
} from "../controllers/user.js";
import { isAuth } from "../middlewares/isAuth.js";
import { createRateLimiter } from "../middlewares/rateLimit.js";

const router = express.Router();

const authRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: "Too many authentication attempts. Please wait a minute.",
});

router.post("/register", authRateLimit, registerUser);
router.post("/login-email", authRateLimit, loginWithEmail);
router.post("/login", authRateLimit, loginUser);
router.post("/forgot-password", authRateLimit, forgotPassword);
router.post("/reset-password", authRateLimit, resetPassword);
router.get("/me", isAuth, myProfile);
router.get("/master-resume", isAuth, getMasterResume);
router.put("/profile", isAuth, updateProfile);
router.put("/password", isAuth, updatePassword);

export default router;
