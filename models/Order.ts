import mongoose, { Schema } from "mongoose";

const orderSchema = new Schema({
  // Exactly one of user or guest is set; guests only buy gifts by card or demo code.
  user: { type: Schema.Types.ObjectId, ref: "User" },
  guest: {
    type: new Schema({
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, match: /^\+965[24569]\d{7}$/ },
      ipHash: { type: String, required: true, select: false },
    }, { _id: false }),
    default: undefined,
  },
  guestTokenHash: { type: String, select: false },
  type: { type: String, enum: ["gift", "topup"], required: true },
  items: [{
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    shares: { type: Number, required: true, min: 0.001 },
    price: { type: Number, required: true, min: 0 },
    occasion: { type: String },
    theme: { type: String },
  }],
  recipientName: { type: String, trim: true, maxlength: 120 },
  message: { type: String, maxlength: 500, default: "" },
  fee: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  paidFromWallet: { type: Number, default: 0, min: 0 },
  paidByCard: { type: Number, default: 0, min: 0 },
  paymentMethod: { type: String, enum: ["wallet", "card", "demo"] },
  priceLockedAt: { type: Date, default: Date.now },
  priceLockExpiresAt: { type: Date },
  reservationExpiresAt: { type: Date },
  tapChargeId: { type: String, unique: true, sparse: true },
  status: { type: String, enum: ["pending", "paid", "cancelled"], default: "pending" },
  createdAt: { type: Date, default: Date.now },
});
orderSchema.index({ "guest.ipHash": 1, createdAt: -1 }, { sparse: true });
orderSchema.pre("validate", function () {
  const hasUser = Boolean(this.user);
  const hasGuest = Boolean(this.guest);
  if (hasUser === hasGuest) this.invalidate("user", "An order needs exactly one of a user or a guest.");
  // guestTokenHash is select:false, so a reloaded order (e.g. demo/Tap finalize setting status "paid") doesn't carry it; only check it when present in the document.
  const missingToken = (this.isNew || this.isSelected("guestTokenHash")) && !this.guestTokenHash;
  if (hasGuest && (this.type !== "gift" || (this.paymentMethod !== "card" && this.paymentMethod !== "demo") || missingToken)) {
    this.invalidate("guest", "Guest orders must be card or demo gifts with an access token.");
  }
});

export default mongoose.models.Order || mongoose.model("Order", orderSchema);
