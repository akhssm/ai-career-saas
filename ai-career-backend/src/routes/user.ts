import express from "express";
import {
  loginUser,
  loginWithEmail,
  myProfile,
  registerUser,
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
router.get("/me", isAuth, myProfile);
router.put("/profile", isAuth, updateProfile);
router.put("/password", isAuth, updatePassword);

export default router;
