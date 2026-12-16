import mongoose, { Schema } from "mongoose";

const contactMessageSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, maxlength: 254 },
  message: { type: String, required: true, trim: true, maxlength: 2000 },
  read: { type: Boolean, default: false },
  repliedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
  // Keyed hash of the sender's IP, only used to rate limit the public form; the raw IP is never stored.
  ipHash: { type: String, maxlength: 64 },
});
contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ ipHash: 1, createdAt: -1 });

export default mongoose.models.ContactMessage || mongoose.model("ContactMessage", contactMessageSchema);
