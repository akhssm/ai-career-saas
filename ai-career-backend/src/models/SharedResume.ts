import mongoose, { Document, Schema } from "mongoose";

export type ResumeTemplate = "classic" | "modern" | "executive";

export interface ISharedResume extends Document {
  shareId: string;
  userId: mongoose.Types.ObjectId;
  template: ResumeTemplate;
  resumeData: Record<string, any>;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<ISharedResume>(
  {
    shareId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    template: {
      type: String,
      enum: ["classic", "modern", "executive"],
      default: "classic",
    },
    resumeData: {
      type: Schema.Types.Mixed,
      required: true,
    },
    views: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const SharedResume = mongoose.model<ISharedResume>("SharedResume", schema);

export default SharedResume;
