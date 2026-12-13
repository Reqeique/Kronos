"use client";

import { Badge } from "@/components/ui/badge";

const STATUS_DOT_STYLES: Record<string, string> = {
  IN_PROGRESS: "bg-blue-500",
  DISPATCHED: "bg-blue-400",
  COMPLETED: "bg-emerald-500",
  SCHEDULED: "bg-neutral-400",
  WAITING: "bg-amber-500",
  TIMED_OUT: "bg-orange-500",
  FAILED: "bg-red-500",
};

export function StatusBadge({
  status,
  size = "default",
}: {
  status: string;
  size?: "sm" | "default";
}) {
  const dotColor = STATUS_DOT_STYLES[status] ?? "bg-neutral-400";
  return (
    <Badge variant="outline" size={size} className="font-mono tracking-tight">
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${dotColor}`}
      />
      {status}
    </Badge>
  );
}
