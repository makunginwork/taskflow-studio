export type OrderStatus = "PENDING_DEPOSIT" | "IN_PROGRESS" | "DELIVERED";

export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING_DEPOSIT: ["IN_PROGRESS"],
  IN_PROGRESS: ["DELIVERED"],
  DELIVERED: [],
};

/**
 * Returns true when transitioning an order status is permitted:
 * - Same status (metadata-only edits) is always allowed.
 * - Forward state transitions must follow PENDING_DEPOSIT -> IN_PROGRESS -> DELIVERED.
 */
export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  if (current === next) return true;
  return ALLOWED_TRANSITIONS[current].includes(next);
}
