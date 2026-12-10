import { useCallback, useEffect, useState } from "react";
import { bookingsApi, eventsApi } from "../api/endpoints";
import { EventCard } from "../components/EventCard";
import { EventFilterBar } from "../components/EventFilterBar";
import { Alert, errorText } from "../components/ui";
import type { EventFilters, EventItem } from "../types";

const EMPTY_FILTERS: EventFilters = {};

function hasFilters(filters: EventFilters): boolean {
  return Object.values(filters).some((value) => value !== undefined && value !== "");
}

/** Date inputs give a local calendar day; the API wants full timestamps. */
function toApiFilters(filters: EventFilters): EventFilters {
  return {
    ...filters,
    date_from: filters.date_from ? new Date(`${filters.date_from}T00:00:00`).toISOString() : undefined,
    date_to: filters.date_to ? new Date(`${filters.date_to}T23:59:59`).toISOString() : undefined,
  };
}

export default function DashboardPage() {
  const [filters, setFilters] = useState<EventFilters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<EventFilters>(EMPTY_FILTERS);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async (active: EventFilters) => {
    try {
      const result = hasFilters(active)
        ? await eventsApi.search(toApiFilters(active))
        : await eventsApi.listUpcoming();
      setEvents(result);
    } catch (err) {
      setError(errorText(err));
      setEvents([]);
    }
  }, []);

  useEffect(() => {
    void load(applied);
  }, [applied, load]);

  function search() {
    setError(null);
    setApplied({ ...filters });
  }

  function clear() {
    setError(null);
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
  }

  async function book(event: EventItem, tickets: number) {
    setError(null);
    setNotice(null);
    try {
      await bookingsApi.book(event.id, tickets);
      setNotice(`Booked ${tickets} ticket${tickets === 1 ? "" : "s"} for ${event.name}`);
      await load(applied);
    } catch (err) {
      setError(errorText(err));
    }
  }

  const filtered = hasFilters(applied);
  const count = events?.length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Upcoming events</h1>
        <p className="mt-1 text-sm text-slate-500">Find something great to do and book your seats.</p>
      </div>
      <EventFilterBar value={filters} onChange={setFilters} onSearch={search} onClear={clear} />
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      {events === null ? (
        <p className="py-12 text-center text-slate-500">Loading events…</p>
      ) : count === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
          <p className="text-4xl" aria-hidden>🔍</p>
          <p className="mt-2 font-medium text-slate-700">No events found</p>
          <p className="text-sm text-slate-500">Try different filters or check back later.</p>
        </div>
      ) : (
        <>
          <p className="text-sm font-medium text-slate-500">
            {filtered ? `${count} event${count === 1 ? "" : "s"} found` : `${count} upcoming event${count === 1 ? "" : "s"}`}
          </p>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={book} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
