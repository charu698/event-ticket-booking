import { describe, expect, it } from "vitest";
import type { Booking, EventItem } from "../types";
import { bookingBlockReason, canCancel, hasStarted, isSoldOut } from "./eventRules";

const NOW = new Date("2027-01-01T12:00:00Z");

const event = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "ROCK",
  name: "Rock Night",
  venue: "Arena",
  category: "concert",
  starts_at: "2027-02-01T19:00:00Z",
  price: 50,
  seats_available: 10,
  ...overrides,
});

const booking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 7,
  tickets: 2,
  total_price: 100,
  status: "confirmed",
  booked_at: "2026-12-20T10:00:00Z",
  event: event(),
  ...overrides,
});

describe("event rules", () => {
  it("detects sold out events", () => {
    expect(isSoldOut(event({ seats_available: 0 }))).toBe(true);
    expect(isSoldOut(event())).toBe(false);
  });

  it("detects events that have started", () => {
    expect(hasStarted(event({ starts_at: "2027-01-01T12:00:00Z" }), NOW)).toBe(true);
    expect(hasStarted(event(), NOW)).toBe(false);
  });

  it("explains why an event cannot be booked", () => {
    expect(bookingBlockReason(event(), NOW)).toBeNull();
    expect(bookingBlockReason(event({ seats_available: 0 }), NOW)).toBe("Sold out");
    expect(bookingBlockReason(event({ starts_at: "2026-12-31T00:00:00Z" }), NOW)).toBe(
      "Event has started",
    );
  });

  it("allows cancelling only confirmed bookings for events that have not started", () => {
    expect(canCancel(booking(), NOW)).toBe(true);
    expect(canCancel(booking({ status: "cancelled" }), NOW)).toBe(false);
    expect(
      canCancel(booking({ event: event({ starts_at: "2026-12-31T00:00:00Z" }) }), NOW),
    ).toBe(false);
  });
});
