import { statusColor } from "@/lib/config";

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className="inline-flex rounded-full px-2.5 py-1 text-xs font-semibold text-white"
      style={{ backgroundColor: statusColor(status) }}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
