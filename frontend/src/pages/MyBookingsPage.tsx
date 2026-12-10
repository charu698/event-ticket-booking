import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingsApi } from "../api/endpoints";
import { CategoryBadge } from "../components/CategoryBadge";
import { Alert, Button, errorText } from "../components/ui";
import { canCancel, hasStarted } from "../lib/eventRules";
import { formatDateTime, formatPrice } from "../lib/format";
import type { Booking } from "../types";

function StatusPill({ booking }: { booking: Booking }) {
  if (booking.status === "cancelled") {
    return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">Cancelled</span>;
  }
  if (hasStarted(booking.event)) {
    return <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">Confirmed · event started</span>;
  }
  return <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">Confirmed</span>;
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  useEffect(() => {
    bookingsApi
      .mine()
      .then(setBookings)
      .catch((err) => {
        setError(errorText(err));
        setBookings([]);
      });
  }, []);

  async function cancel(booking: Booking) {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.event.name}?`)) return;
    setError(null);
    setCancellingId(booking.id);
    try {
      const updated = await bookingsApi.cancel(booking.id);
      setBookings((current) => current?.map((b) => (b.id === updated.id ? updated : b)) ?? null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">My bookings</h1>
        <p className="mt-1 text-sm text-slate-500">You can cancel a booking any time before the event starts.</p>
      </div>
      {error && <Alert>{error}</Alert>}
      {bookings === null ? (
        <p className="py-12 text-center text-slate-500">Loading bookings…</p>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
          <p className="text-4xl" aria-hidden>🎟️</p>
          <p className="mt-2 font-medium text-slate-700">No bookings yet</p>
          <Link to="/" className="text-sm font-semibold text-indigo-600 hover:text-indigo-500">
            Browse upcoming events →
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <li
              key={booking.id}
              className={`flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between ${booking.status === "cancelled" ? "opacity-70" : ""}`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={booking.event.category} />
                  <StatusPill booking={booking} />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">{booking.event.name}</h2>
                <p className="text-sm text-slate-500">
                  {booking.event.venue} · {formatDateTime(booking.event.starts_at)}
                </p>
                <p className="text-xs text-slate-400">Booked {formatDateTime(booking.booked_at)}</p>
              </div>
              <div className="flex items-center justify-between gap-6 sm:justify-end">
                <div className="text-right">
                  <p className="text-sm text-slate-500">{`${booking.tickets} ticket${booking.tickets === 1 ? "" : "s"}`}</p>
                  <p className="text-lg font-bold text-slate-900">{formatPrice(booking.total_price)}</p>
                </div>
                {canCancel(booking) && (
                  <Button variant="secondary" disabled={cancellingId === booking.id} onClick={() => cancel(booking)}>
                    {cancellingId === booking.id ? "Cancelling…" : "Cancel"}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
