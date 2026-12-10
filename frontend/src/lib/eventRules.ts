import type { Booking, EventItem } from "../types";

export function isSoldOut(event: EventItem): boolean {
  return event.seats_available <= 0;
}

export function hasStarted(event: EventItem, now: Date = new Date()): boolean {
  return new Date(event.starts_at).getTime() <= now.getTime();
}

/** Returns a short label explaining why booking is blocked, or null if it is allowed. */
export function bookingBlockReason(event: EventItem, now: Date = new Date()): string | null {
  if (hasStarted(event, now)) return "Event has started";
  if (isSoldOut(event)) return "Sold out";
  return null;
}

export function canCancel(booking: Booking, now: Date = new Date()): boolean {
  return booking.status === "confirmed" && !hasStarted(booking.event, now);
}
