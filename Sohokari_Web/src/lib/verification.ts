import { requiresTradeLicense } from "@sohokari/api-types";

/**
 * What the verification page lets a provider do. Documents under review, or already approved,
 * can't be sent again. The NID is always needed, and a trade licence only in the categories that need one.
 */
export function verificationState(
  status: string | null | undefined,
  category: string | null | undefined,
  uploads: { nid: boolean; licence: boolean },
): { locked: boolean; needsLicence: boolean; canSubmit: boolean } {
  const locked = status === "PENDING_REVIEW" || status === "APPROVED";
  const needsLicence = requiresTradeLicense(category);
  const canSubmit = !locked && uploads.nid && (!needsLicence || uploads.licence);
  return { locked, needsLicence, canSubmit };
}
