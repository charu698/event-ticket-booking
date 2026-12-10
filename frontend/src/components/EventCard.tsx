import { useState } from "react";
import { bookingBlockReason } from "../lib/eventRules";
import { formatDateTime, formatPrice } from "../lib/format";
import type { EventItem } from "../types";
import { CategoryBadge } from "./CategoryBadge";
import { Button } from "./ui";

interface Props {
  event: EventItem;
  onBook: (event: EventItem, tickets: number) => Promise<void>;
}

function seatsLabel(seats: number): string {
  if (seats === 0) return "No seats left";
  return `${seats} seat${seats === 1 ? "" : "s"} left`;
}

export function EventCard({ event, onBook }: Props) {
  const [tickets, setTickets] = useState("1");
  const [busy, setBusy] = useState(false);
  const blocked = bookingBlockReason(event);
  const count = Number(tickets);
  const validCount = Number.isInteger(count) && count >= 1 && count <= event.seats_available;
  const lowStock = event.seats_available > 0 && event.seats_available <= 5;

  async function handleBook() {
    setBusy(true);
    try {
      await onBook(event, count);
      setTickets("1");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <CategoryBadge category={event.category} />
        <span className="font-mono text-xs text-slate-400">{event.code}</span>
      </div>
      <h3 className="mt-3 text-lg font-semibold text-slate-900">{event.name}</h3>
      <dl className="mt-2 space-y-1 text-sm text-slate-600">
        <div className="flex gap-2">
          <dt aria-label="Venue">📍</dt>
          <dd>{event.venue}</dd>
        </div>
        <div className="flex gap-2">
          <dt aria-label="Date">🗓️</dt>
          <dd>{formatDateTime(event.starts_at)}</dd>
        </div>
      </dl>
      <div className="mt-4 flex items-end justify-between">
        <span className="text-2xl font-bold text-slate-900">{formatPrice(event.price)}</span>
        <span className={`text-sm font-medium ${event.seats_available === 0 ? "text-rose-600" : lowStock ? "text-amber-600" : "text-slate-500"}`}>
          {seatsLabel(event.seats_available)}
        </span>
      </div>
      <div className="mt-4 flex items-end gap-3 border-t border-slate-100 pt-4">
        {!blocked && (
          <div className="w-24">
            <label htmlFor={`tickets-${event.id}`} className="mb-1 block text-xs font-medium text-slate-500">
              Tickets
            </label>
            <input
              id={`tickets-${event.id}`}
              type="number"
              min={1}
              max={event.seats_available}
              step={1}
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="block w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
            />
          </div>
        )}
        <Button className="flex-1" disabled={Boolean(blocked) || !validCount || busy} onClick={handleBook}>
          {blocked ?? (busy ? "Booking…" : "Book")}
        </Button>
      </div>
    </article>
  );
}
