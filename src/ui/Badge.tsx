import type { OrderStatus } from "@/domain/order-status";
import { STATUS_LABELS } from "@/domain/order-status";
import { cn } from "@/lib/cn";

const TONES: Record<OrderStatus, string> = {
  new: "bg-accent-soft text-accent-strong",
  contacted: "bg-warning-soft text-warning",
  confirmed: "bg-success-soft text-success",
  done: "bg-surface-2 text-muted",
  cancelled: "bg-danger-soft text-danger",
};
export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return <span className={cn("inline-flex items-center rounded-[8px] px-2 py-0.5 text-[12px] font-semibold", TONES[status], className)}>{STATUS_LABELS[status]}</span>;
}
