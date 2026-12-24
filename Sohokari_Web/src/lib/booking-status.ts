/** Done jobs: completed, or completed and then reviewed. Both can be paid for and have an invoice. */
const COMPLETED_LIKE = new Set(["COMPLETED", "REVIEWED"]);

export function isCompletedLike(status: string | null | undefined): boolean {
  return status != null && COMPLETED_LIKE.has(status);
}
