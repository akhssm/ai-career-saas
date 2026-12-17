import mongoose from "mongoose";
import TryCatch from "../middlewares/trycatch.js";
import { AuthenticatedRequest } from "../middlewares/isAuth.js";
import Application, { ApplicationStatus } from "../models/Application.js";

const VALID_STATUSES = new Set<ApplicationStatus>([
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
]);

export const listApplications = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const filter: Record<string, unknown> = { userId };
    const statusParam = String(req.query.status || "");
    if (VALID_STATUSES.has(statusParam as ApplicationStatus)) {
      filter.status = statusParam;
    }

    const applications = await Application.find(filter)
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    res.json({ applications });
  }
);

export const createApplication = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const {
      role = "",
      company = "",
      location = "Remote",
      salary = "",
      jobUrl = "",
      status = "saved",
      notes = "",
      resumeVariant = "",
      followUpDate = null,
    } = req.body;

    if (!String(role).trim() || !String(company).trim()) {
      return res
        .status(400)
        .json({ message: "Role and company are required" });
    }

    const normalizedStatus = VALID_STATUSES.has(status as ApplicationStatus)
      ? (status as ApplicationStatus)
      : "saved";

    const application = await Application.create({
      userId,
      role: String(role).trim(),
      company: String(company).trim(),
      location: String(location || "Remote").trim(),
      salary: String(salary || "").trim(),
      jobUrl: String(jobUrl || "").trim(),
      status: normalizedStatus,
      notes: String(notes || "").trim(),
      resumeVariant: String(resumeVariant || "").trim(),
      followUpDate: followUpDate ? new Date(followUpDate) : null,
      appliedAt: new Date(),
    });

    res.status(201).json({
      message: "Saved to Job Tracker",
      application,
    });
  }
);

export const updateApplication = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    const id = String(req.params.id || "");
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid application ID" });
    }

    const updates: Record<string, unknown> = {};
    const {
      role,
      company,
      location,
      salary,
      jobUrl,
      status,
      notes,
      resumeVariant,
      followUpDate,
    } = req.body;

    if (typeof role === "string" && role.trim()) updates.role = role.trim();
    if (typeof company === "string" && company.trim())
      updates.company = company.trim();
    if (typeof location === "string") updates.location = location.trim();
    if (typeof salary === "string") updates.salary = salary.trim();
    if (typeof jobUrl === "string") updates.jobUrl = jobUrl.trim();
    if (typeof notes === "string") updates.notes = notes.trim();
    if (typeof resumeVariant === "string")
      updates.resumeVariant = resumeVariant.trim();
    if (followUpDate === null || followUpDate === "") {
      updates.followUpDate = null;
    } else if (typeof followUpDate === "string") {
      updates.followUpDate = new Date(followUpDate);
    }
    if (typeof status === "string" && VALID_STATUSES.has(status as ApplicationStatus)) {
      updates.status = status;
    }

    const updated = await Application.findOneAndUpdate(
      { _id: id, userId },
      { $set: updates },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: "Application not found" });
    }

    res.json({
      message: "Application updated",
      application: updated,
    });
  }
);

export const deleteApplication = TryCatch(
  async (req: AuthenticatedRequest, res) => {
    const userId = req.user?._id;
    const id = String(req.params.id || "");
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid application ID" });
    }

    const deleted = await Application.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return res.status(404).json({ message: "Application not found" });
    }

    res.json({ message: "Application deleted" });
  }
);
