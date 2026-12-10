import type { Booking, EventItem } from "../types";

export const makeEvent = (overrides: Partial<EventItem> = {}): EventItem => ({
  id: 1,
  code: "ROCK-2027",
  name: "Rock Night",
  venue: "Arena Hall",
  category: "concert",
  starts_at: "2099-03-01T19:00:00Z",
  price: 1499,
  seats_available: 20,
  ...overrides,
});

export const makeBooking = (overrides: Partial<Booking> = {}): Booking => ({
  id: 10,
  tickets: 2,
  total_price: 2998,
  status: "confirmed",
  booked_at: "2026-12-01T10:00:00Z",
  event: makeEvent(),
  ...overrides,
});
