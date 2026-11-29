import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const mobilePattern = /^[6-9]\d{9}$/;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, match: emailPattern },
    phone: { type: String, required: true, unique: true, trim: true, match: mobilePattern },
    password: {
      type: String,
      required: true,
      select: false,
      validate: {
        validator: (value) => value.length >= 8 && Buffer.byteLength(value, "utf8") <= 72,
        message: "Password must be 8–72 bytes",
      },
    },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } },
);

userSchema.pre("save", async function () {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 12);
  }
});

export default mongoose.model("User", userSchema);
