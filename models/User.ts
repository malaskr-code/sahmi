import mongoose, { Schema } from "mongoose";

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  phone: { type: String, required: true, trim: true },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  adminGrantedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  adminGrantedAt: { type: Date, default: null },
  disabled: { type: Boolean, default: false },
  walletRevision: { type: Number, default: 0, select: false },
  // Opt-out for occasion gift reminders (Eid, Ramadan, National Day, graduation).
  occasionReminders: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.models.User || mongoose.model("User", userSchema);
