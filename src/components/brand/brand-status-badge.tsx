import type { BrandValueStatus } from "@/lib/brand/types";

const statusClassNames: Record<BrandValueStatus, string> = {
  approved: "bg-emerald-50 text-emerald-800",
  provisional: "bg-amber-50 text-amber-800",
  unavailable: "bg-brand-surface text-brand-muted",
};

export function BrandStatusBadge({ status }: { status: BrandValueStatus }) {
  return (
    <span
      aria-label={`Content status: ${status}`}
      className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClassNames[status]}`}
    >
      {status}
    </span>
  );
}
