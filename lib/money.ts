export const KWD_FILS_PER_UNIT = 1000;
export const TOPUP_AMOUNT_INCREMENT_FILS = 10;
// Service fee: 1.5% of the gift subtotal, never below 0.250 KWD.
export const SERVICE_FEE_PER_MILLE = 15;
export const MIN_SERVICE_FEE_FILS = 250;
export const MIN_TOPUP_FILS = 1000;
export const MIN_CARD_PAYMENT_FILS = 100;

export function kwdToFils(value: number): number {
  if (!Number.isFinite(value) || value < 0) throw new Error("Invalid KWD amount.");
  const exactFils = value * KWD_FILS_PER_UNIT;
  const fils = Math.round(exactFils);
  if (Math.abs(exactFils - fils) > 0.00001) {
    throw new Error("KWD amounts must be whole fils.");
  }
  return fils;
}

// Rounded half up to the nearest fils with integer maths, so client and server always agree.
export function serviceFeeFils(subtotalFils: number): number {
  if (!Number.isSafeInteger(subtotalFils) || subtotalFils < 0) throw new Error("Invalid subtotal.");
  return Math.max(MIN_SERVICE_FEE_FILS, Math.floor((subtotalFils * SERVICE_FEE_PER_MILLE + 500) / 1000));
}

export function filsToKwd(fils: number): number {
  if (!Number.isSafeInteger(fils)) throw new Error("Invalid fils amount.");
  return fils / KWD_FILS_PER_UNIT;
}

export function parseTopupFils(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  try {
    const fils = kwdToFils(value);
    return fils >= MIN_TOPUP_FILS && fils % TOPUP_AMOUNT_INCREMENT_FILS === 0 ? fils : null;
  } catch {
    return null;
  }
}

export function walletBalanceFils(value: number): number {
  if (!Number.isFinite(value)) throw new Error("Invalid wallet balance.");
  const fils = Math.round(value * KWD_FILS_PER_UNIT);
  if (Math.abs(value * KWD_FILS_PER_UNIT - fils) > 0.01) throw new Error("Invalid wallet balance.");
  return fils;
}
