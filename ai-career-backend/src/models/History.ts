import mongoose, { Document, Schema } from "mongoose";

export type HistoryType =
  | "analyse"
  | "job-matcher"
  | "interview"
  | "resume-build"
  | "cover-letter"
  | "linkedin"
  | "roadmap";

export interface IHistory extends Document {
  userId: mongoose.Types.ObjectId;
  type: HistoryType;
  title: string;
  meta?: Record<string, any>;
  result: any;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<IHistory>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "analyse",
        "job-matcher",
        "interview",
        "resume-build",
        "cover-letter",
        "linkedin",
        "roadmap",
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    meta: {
      type: Schema.Types.Mixed,
      default: {},
    },
    result: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  { timestamps: true }
);

schema.index({ userId: 1, createdAt: -1 });

const History = mongoose.model<IHistory>("History", schema);

export default History;
