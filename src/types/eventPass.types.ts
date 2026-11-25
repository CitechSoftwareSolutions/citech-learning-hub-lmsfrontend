/** State of a guest's personal session link (the link itself is never shown) */
export type BookingPassStatus = "NONE" | "ACTIVE" | "EXPIRED" | "DEACTIVATED";

export interface BookingPass {
  /** A website guest of an online session, paid: the only bookings that get a link */
  eligible: boolean;
  status: BookingPassStatus;
  issuedAt: string | null;
  /** When an admin switched it off, if they did */
  revokedAt: string | null;
  /** When the guest last opened it */
  lastOpenedAt: string | null;
  /** When it stops working by itself */
  expiresAt: string;
}
