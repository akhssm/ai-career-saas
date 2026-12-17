import crypto from "crypto";
import TryCatch from "../middlewares/trycatch.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import SharedResume, { ResumeTemplate } from "../models/SharedResume.js";

const VALID_TEMPLATES = new Set<ResumeTemplate>([
  "classic",
  "modern",
  "executive",
]);

export const createShareLink = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const { resumeData, template = "classic" } = req.body;
    if (!resumeData || !resumeData.name) {
      return res.status(400).json({ message: "Resume data is required" });
    }

    const safeTemplate: ResumeTemplate = VALID_TEMPLATES.has(
      template as ResumeTemplate
    )
      ? (template as ResumeTemplate)
      : "classic";

    const shareId = crypto.randomBytes(6).toString("hex");
    const shared = await SharedResume.create({
      shareId,
      userId,
      template: safeTemplate,
      resumeData,
    });

    res.status(201).json({
      shareId: shared.shareId,
      message: "Public resume link created",
    });
  }
);

export const getSharedResume = TryCatch(async (req, res) => {
  const shareId = String(req.params.shareId || "").trim();
  if (!shareId) {
    return res.status(400).json({ message: "Share ID is required" });
  }

  const shared = await SharedResume.findOneAndUpdate(
    { shareId },
    { $inc: { views: 1 } },
    { new: true }
  ).lean();

  if (!shared) {
    return res.status(404).json({ message: "Shared resume not found" });
  }

  res.json({
    shareId: shared.shareId,
    template: shared.template,
    resumeData: shared.resumeData,
    views: shared.views,
    createdAt: shared.createdAt,
  });
});

export const deleteShareLink = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    const shareId = String(req.params.shareId || "").trim();
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const deleted = await SharedResume.findOneAndDelete({ shareId, userId });
    if (!deleted) {
      return res.status(404).json({ message: "Shared resume not found" });
    }

    res.json({ message: "Share link removed" });
  }
);

export const listMyShares = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const items = await SharedResume.find({ userId })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const shares = items.map((s) => ({
      shareId: s.shareId,
      template: s.template,
      name: (s.resumeData as { name?: string })?.name || "Resume",
      views: s.views,
      createdAt: s.createdAt,
    }));

    res.json({ shares });
  }
);
