import mongoose from "mongoose";

const userSessionSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    expires_at: { type: Date, required: true },
    created_at: { type: Date, default: Date.now, immutable: true },
  },
  { versionKey: false },
);

userSessionSchema.index({ user_id: 1 });
userSessionSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("UserSession", userSessionSchema);
