import mongoose, { Schema } from "mongoose";

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, maxlength: 240 },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  // Set only on generated notifications (e.g. "occasion:eid_al_fitr:2027") so a job can never send the same one twice.
  dedupeKey: { type: String, maxlength: 120 },
});
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, dedupeKey: 1 }, { unique: true, partialFilterExpression: { dedupeKey: { $exists: true } } });

export default mongoose.models.Notification || mongoose.model("Notification", notificationSchema);
