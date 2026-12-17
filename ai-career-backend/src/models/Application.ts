import mongoose, { Document, Schema } from "mongoose";

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "interview"
  | "offer"
  | "rejected";

export interface IApplication extends Document {
  userId: mongoose.Types.ObjectId;
  role: string;
  company: string;
  location: string;
  salary: string;
  jobUrl: string;
  status: ApplicationStatus;
  notes: string;
  resumeVariant: string;
  followUpDate?: Date | null;
  appliedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IApplication>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
    },
    location: {
      type: String,
      default: "Remote",
      trim: true,
    },
    salary: {
      type: String,
      default: "",
      trim: true,
    },
    jobUrl: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["saved", "applied", "interview", "offer", "rejected"],
      default: "saved",
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
    resumeVariant: {
      type: String,
      default: "",
      trim: true,
    },
    followUpDate: {
      type: Date,
      default: null,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

schema.index({ userId: 1, updatedAt: -1 });

const Application = mongoose.model<IApplication>("Application", schema);

export default Application;
