import mongoose, { Document, Schema } from "mongoose";

export interface IPreferencePair extends Document {
  userId: mongoose.Types.ObjectId;
  sectionLabel: string;
  beforeText: string;
  afterText: string;
  accepted: boolean;
  jobDescriptionSnippet: string;
  createdAt: Date;
}

const schema = new Schema<IPreferencePair>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sectionLabel: { type: String, required: true, trim: true },
    beforeText: { type: String, required: true },
    afterText: { type: String, required: true },
    accepted: { type: Boolean, required: true },
    jobDescriptionSnippet: { type: String, default: "" },
  },
  { timestamps: true }
);

const PreferencePair = mongoose.model<IPreferencePair>(
  "PreferencePair",
  schema
);

export default PreferencePair;
