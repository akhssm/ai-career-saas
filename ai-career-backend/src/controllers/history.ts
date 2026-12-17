import mongoose from "mongoose";
import TryCatch from "../middlewares/trycatch.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import History, { HistoryType } from "../models/History.js";

const VALID_TYPES = new Set<HistoryType>([
  "analyse",
  "job-matcher",
  "interview",
  "resume-build",
  "cover-letter",
  "linkedin",
  "roadmap",
]);

export const listHistory = TryCatch(async (req: AuthenticatedRequest, res) => {
  const userId = req.user?._id;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const filter: Record<string, any> = { userId };
  const typeParam = req.query.type as string | undefined;
  if (typeParam && VALID_TYPES.has(typeParam as HistoryType)) {
    filter.type = typeParam;
  }

  const limitParam = Number(req.query.limit || 30);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 50)
    : 30;

  const items = await History.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  res.json({ items });
});

export const getHistoryItem = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    const id = String(req.params.id || "");
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid history ID" });
    }

    const item = await History.findOne({ _id: id, userId }).lean();
    if (!item) {
      return res.status(404).json({ message: "History item not found" });
    }

    res.json({ item });
  }
);

export const deleteHistoryItem = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    const id = String(req.params.id || "");
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid history ID" });
    }

    const deleted = await History.findOneAndDelete({
      _id: id,
      userId,
    });
    if (!deleted) {
      return res.status(404).json({ message: "History item not found" });
    }

    res.json({ message: "Deleted" });
  }
);
