/** A provider whose documents an admin approved. Missing fields (a backend not yet redeployed) mean not verified. */
export function isVerified(p: { verified?: boolean | null; verificationStatus?: string | null }): boolean {
  return p.verified === true || p.verificationStatus === "APPROVED";
}

/** Whether a customer can book this provider now. Like the backend: not rejected, and available. */
export function canBook(p: { verificationStatus?: string | null; isAvailable?: boolean | null }): boolean {
  return p.verificationStatus !== "REJECTED" && p.isAvailable === true;
}
