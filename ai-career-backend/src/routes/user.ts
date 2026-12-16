import express from "express";
import { loginUser, myProfile } from "../controllers/user.js";
import { isAuth } from "../middlewares/isAuth.js";
import { createRateLimiter } from "../middlewares/rateLimit.js";

const router = express.Router();

const loginRateLimit = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: "Too many login attempts. Please wait a minute.",
});

router.post("/login", loginRateLimit, loginUser);
router.get("/me", isAuth, myProfile);

export default router;
