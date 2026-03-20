import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    fullName: {
      type: String,
      default: "",
    },
    businessName: {
      type: String,
      default: "",
    },
    gstin: {
      type: String,
      default: "",
    },
    creditsUsed: {
      type: Number,
      default: 0,
    },
    creditsLimit: {
      type: Number,
      default: 10,
    },
    plan: {
      type: String,
      enum: ["FREE", "PRO"],
      default: "FREE",
    },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
