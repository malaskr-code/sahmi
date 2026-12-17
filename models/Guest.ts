import mongoose, { Schema } from "mongoose";

// One row per guest buyer (keyed by phone) so guests are easy to find in the database.
// Each guest order also keeps its own name/phone copy in Order.guest.
const guestSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  phone: { type: String, required: true, unique: true, match: /^\+965[24569]\d{7}$/ },
  orders: { type: Number, default: 0, min: 0 },
  firstOrderAt: { type: Date },
  lastOrderAt: { type: Date },
}, { timestamps: true });

export default mongoose.models.Guest || mongoose.model("Guest", guestSchema);
