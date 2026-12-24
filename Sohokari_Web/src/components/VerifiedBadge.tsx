/** The mark shown next to an approved provider's name. Has no hooks, so server pages can use it too. */
export function VerifiedBadge({ label = "Verified" }: { label?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
      <span aria-hidden="true">✓</span>
      {label}
    </span>
  );
}
