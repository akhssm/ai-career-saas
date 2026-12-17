import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  image: string;
  password?: string;
  authProvider: "google" | "local" | "both";
  resetPasswordToken?: string | null;
  resetPasswordExpires?: Date | null;
  targetRole?: string;
  defaultResumeName?: string;
  defaultResumeBase64?: string;
  subscription: Date | null;
  freeRequestsUsed: number;

  hasProAcess(): boolean;
  canMakeRequest(): boolean;
}

const schema: Schema<IUser> = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    image: {
      type: String,
      default: "/user.png",
    },
    password: {
      type: String,
      select: false,
    },
    authProvider: {
      type: String,
      enum: ["google", "local", "both"],
      default: "google",
    },
    resetPasswordToken: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
      default: null,
    },
    targetRole: {
      type: String,
      default: "",
      trim: true,
    },
    defaultResumeName: {
      type: String,
      default: "",
    },
    defaultResumeBase64: {
      type: String,
      select: false,
      default: "",
    },
    subscription: {
      type: Date,
      default: null,
    },
    freeRequestsUsed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

schema.methods.hasProAcess = function (): boolean {
  return !!this.subscription && new Date() < new Date(this.subscription);
};

schema.methods.canMakeRequest = function (): boolean {
  return this.hasProAcess() || this.freeRequestsUsed < 3;
};

const User = mongoose.model<IUser>("User", schema);

export default User;
