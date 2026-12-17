import axios from "axios";
import jwt from "jsonwebtoken";
import { createOAuth2Client } from "../config/googleconfig.js";
import TryCatch from "../middlewares/trycatch.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import User, { IUser } from "../models/User.js";
import {
  createResetToken,
  hashPassword,
  hashResetToken,
  validateCredentials,
  verifyPassword,
} from "../utils/password.js";

function signAuthToken(userId: unknown): string {
  return jwt.sign({ _id: userId }, process.env.JWT_SEC as string, {
    expiresIn: "15d",
  });
}

function sanitizeUser(user: IUser, hasMasterResumeOverride?: boolean) {
  const obj = user.toObject();
  delete obj.password;
  delete obj.defaultResumeBase64;
  obj.hasMasterResume =
    typeof hasMasterResumeOverride === "boolean"
      ? hasMasterResumeOverride
      : Boolean(user.defaultResumeName);
  return obj;
}

export const registerUser = TryCatch(async (req, res) => {
  const { name = "", email = "", password = "" } = req.body;
  const validationError = validateCredentials({
    name,
    email,
    password,
    requireName: true,
  });

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return res.status(409).json({
      message:
        existing.authProvider === "google"
          ? "An account with this email already exists via Google. Please sign in with Google."
          : "An account with this email already exists.",
    });
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    image: "/user.png",
    password: hashPassword(password),
    authProvider: "local",
  });

  const token = signAuthToken(user._id);

  res.status(201).json({
    message: "Account created successfully",
    token,
    user: sanitizeUser(user),
  });
});

export const loginWithEmail = TryCatch(async (req, res) => {
  const { email = "", password = "" } = req.body;
  const validationError = validateCredentials({ email, password });

  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+password"
  );

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  if (!user.password) {
    return res.status(400).json({
      message:
        "This account uses Google Sign-In. Please continue with Google or set a password in Account settings.",
    });
  }

  if (!verifyPassword(password, user.password)) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const token = signAuthToken(user._id);

  res.json({
    message: "User Logged in",
    token,
    user: sanitizeUser(user),
  });
});

export const loginUser = TryCatch(async (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({
      message: "Authorization code is required",
    });
  }

  const client = createOAuth2Client();
  const googleRes = await client.getToken(code);
  client.setCredentials(googleRes.tokens);

  let email = "";
  let name = "";
  let picture = "";

  if (googleRes.tokens.id_token && process.env.GOOGLE_CLIENT_ID) {
    const ticket = await client.verifyIdToken({
      idToken: googleRes.tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    email = payload?.email || "";
    name = payload?.name || "";
    picture = payload?.picture || "";
  }

  if (!email) {
    const userRes = await axios.get(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: {
          Authorization: `Bearer ${googleRes.tokens.access_token}`,
        },
        timeout: 8000,
      }
    );
    email = userRes.data?.email || "";
    name = userRes.data?.name || name;
    picture = userRes.data?.picture || picture;
  }

  if (!email) {
    return res.status(400).json({
      message: "Could not read Google account email",
    });
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  let user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    user = await User.create({
      name,
      email: normalizedEmail,
      image: picture || "/user.png",
      authProvider: "google",
    });
  } else if (user.authProvider === "local") {
    user.authProvider = "both";
    if (!user.image || user.image === "/user.png") {
      user.image = picture || "/user.png";
    }
    await user.save();
  }

  const token = signAuthToken(user._id);

  res.json({
    message: "User Logged in",
    token,
    user: sanitizeUser(user),
  });
});

export const myProfile = TryCatch(async (req: AuthenticatedRequest, res) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  res.json(sanitizeUser(user));
});

export const getMasterResume = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const user = await User.findById(userId).select(
      "+defaultResumeBase64 defaultResumeName"
    );
    if (!user || !user.defaultResumeBase64) {
      return res.status(404).json({ message: "No master resume saved" });
    }

    res.json({
      defaultResumeName: user.defaultResumeName || "Master_Resume.pdf",
      defaultResumeBase64: user.defaultResumeBase64,
    });
  }
);

export const updateProfile = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { name, targetRole, defaultResumeName, defaultResumeBase64 } =
      req.body;

    const updates: Record<string, string> = {};
    if (typeof name === "string" && name.trim()) {
      updates.name = name.trim();
    }
    if (typeof targetRole === "string") {
      updates.targetRole = targetRole.trim();
    }
    if (typeof defaultResumeName === "string") {
      updates.defaultResumeName = defaultResumeName;
    }
    if (typeof defaultResumeBase64 === "string") {
      if (defaultResumeBase64.length > 7 * 1024 * 1024) {
        return res
          .status(400)
          .json({ message: "Saved resume must be under 5MB" });
      }
      updates.defaultResumeBase64 = defaultResumeBase64;
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true }
    );

    res.json({
      message: "Profile updated",
      user: updatedUser ? sanitizeUser(updatedUser) : null,
    });
  }
);

export const updatePassword = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { currentPassword = "", newPassword = "" } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "New password must be at least 6 characters" });
    }

    const user = await User.findById(userId).select("+password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.password) {
      if (!verifyPassword(currentPassword, user.password)) {
        return res
          .status(400)
          .json({ message: "Current password is incorrect" });
      }
    } else if (user.authProvider === "google") {
      user.authProvider = "both";
    }

    user.password = hashPassword(newPassword);
    await user.save();

    res.json({
      message: "Password updated successfully",
      user: sanitizeUser(user),
    });
  }
);

export const forgotPassword = TryCatch(async (req, res) => {
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Please enter a valid email" });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.json({
      message:
        "If an account with that email exists, password reset instructions have been prepared.",
    });
  }

  const { rawToken, tokenHash } = createResetToken();
  user.resetPasswordToken = tokenHash;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  const frontendBase = (
    process.env.FRONTEND_URL?.split(",")[0] || "http://localhost:5174"
  ).trim();
  const resetUrl = `${frontendBase}/reset-password?token=${rawToken}`;

  if (process.env.RESEND_API_KEY) {
    try {
      await axios.post(
        "https://api.resend.com/emails",
        {
          from: process.env.EMAIL_FROM || "CareerAI <onboarding@resend.dev>",
          to: [user.email],
          subject: "Reset your CareerAI password",
          html: `<p>Click the link below to reset your CareerAI password (expires in 15 minutes):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
            "Content-Type": "application/json",
          },
          timeout: 8000,
        }
      );

      return res.json({
        message: "Password reset link sent to your email.",
      });
    } catch (err: any) {
      console.error("Email send failed:", err?.message);
    }
  }

  return res.json({
    message:
      "Password reset link generated (valid for 15 minutes). Use the link below to set a new password.",
    resetUrl: process.env.NODE_ENV === "production" ? undefined : resetUrl,
  });
});

export const resetPassword = TryCatch(async (req, res) => {
  const token = String(req.body.token || "").trim();
  const newPassword = String(req.body.newPassword || "");

  if (!token) {
    return res.status(400).json({ message: "Reset token is required" });
  }
  if (newPassword.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }

  const tokenHash = hashResetToken(token);
  const user = await User.findOne({
    resetPasswordToken: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+password +resetPasswordToken +resetPasswordExpires");

  if (!user) {
    return res
      .status(400)
      .json({ message: "Reset link is invalid or has expired" });
  }

  user.password = hashPassword(newPassword);
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  if (user.authProvider === "google") {
    user.authProvider = "both";
  }
  await user.save();

  res.json({
    message: "Password reset successful. You can now sign in.",
  });
});
