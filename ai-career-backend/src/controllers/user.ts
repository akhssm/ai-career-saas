import axios from "axios";
import jwt from "jsonwebtoken";
import { oauth2client } from "../config/googleconfig.js";
import TryCatch from "../middlewares/trycatch.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import User, { IUser } from "../models/User.js";
import {
  hashPassword,
  validateCredentials,
  verifyPassword,
} from "../utils/password.js";

function signAuthToken(userId: unknown): string {
  return jwt.sign({ _id: userId }, process.env.JWT_SEC as string, {
    expiresIn: "15d",
  });
}

function sanitizeUser(user: IUser) {
  const obj = user.toObject();
  delete obj.password;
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

  const googleRes = await oauth2client.getToken(code);
  oauth2client.setCredentials(googleRes.tokens);

  const userRes = await axios.get(
    `https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${googleRes.tokens.access_token}`
  );

  const { email, name, picture } = userRes.data;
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
  res.json(user);
});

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
      user: updatedUser,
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
