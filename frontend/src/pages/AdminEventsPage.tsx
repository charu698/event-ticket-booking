import { useEffect, useState } from "react";
import { eventsApi } from "../api/endpoints";
import { CategoryBadge } from "../components/CategoryBadge";
import { EventForm } from "../components/EventForm";
import { Modal } from "../components/Modal";
import { Alert, Button, errorText } from "../components/ui";
import { formatDateTime, formatPrice } from "../lib/format";
import type { EventInput, EventItem } from "../types";

type Editing = { mode: "create" } | { mode: "edit"; event: EventItem } | null;

function AddSeatsControl({ event, onAdd }: { event: EventItem; onAdd: (seats: number) => Promise<void> }) {
  const [seats, setSeats] = useState("");
  const count = Number(seats);
  const valid = Number.isInteger(count) && count >= 1;

  async function submit() {
    await onAdd(count);
    setSeats("");
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={`add-seats-${event.id}`} className="sr-only">
        Seats to add for {event.name}
      </label>
      <input
        id={`add-seats-${event.id}`}
        type="number"
        min={1}
        step={1}
        placeholder="+ seats"
        value={seats}
        onChange={(e) => setSeats(e.target.value)}
        className="w-20 rounded-lg border-0 px-2 py-1.5 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-indigo-600 focus:outline-none"
      />
      <Button variant="secondary" className="px-3 py-1.5" disabled={!valid} onClick={submit}>
        Add seats
      </Button>
    </div>
  );
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    eventsApi
      .listUpcoming()
      .then(setEvents)
      .catch((err) => {
        setError(errorText(err));
        setEvents([]);
      });
  }, []);

  const replace = (updated: EventItem) =>
    setEvents((current) => current?.map((e) => (e.id === updated.id ? updated : e)) ?? null);

  async function run(action: () => Promise<string>) {
    setError(null);
    setNotice(null);
    try {
      setNotice(await action());
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function save(data: EventInput) {
    // Errors propagate to the form so they show next to the fields.
    if (editing?.mode === "edit") {
      const updated = await eventsApi.update(editing.event.id, data);
      replace(updated);
      setNotice(`Updated ${updated.name}`);
    } else {
      const created = await eventsApi.create(data);
      setEvents((current) =>
        [...(current ?? []), created].sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
      );
      setNotice(`Created ${created.name}`);
    }
    setError(null);
    setEditing(null);
  }

  function remove(event: EventItem) {
    if (!window.confirm(`Delete ${event.name}? Its bookings will be removed too.`)) return;
    void run(async () => {
      await eventsApi.remove(event.id);
      setEvents((current) => current?.filter((e) => e.id !== event.id) ?? null);
      return `Deleted ${event.name}`;
    });
  }

  const addSeats = (event: EventItem) => (seats: number) =>
    run(async () => {
      replace(await eventsApi.addSeats(event.id, seats));
      return `Added ${seats} seats to ${event.name}`;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Manage events</h1>
          <p className="mt-1 text-sm text-slate-500">Create, edit and delete events, and release more seats.</p>
        </div>
        <Button onClick={() => setEditing({ mode: "create" })}>+ New event</Button>
      </div>
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert>{error}</Alert>}
      {events === null ? (
        <p className="py-12 text-center text-slate-500">Loading events…</p>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 py-16 text-center">
          <p className="font-medium text-slate-700">No events yet</p>
          <p className="text-sm text-slate-500">Create the first one with “New event”.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Seats</th>
                <th className="px-4 py-3">Add seats</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((event) => (
                <tr key={event.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{event.name}</div>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <CategoryBadge category={event.category} />
                      <span className="font-mono">{event.code}</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">{event.venue}</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{formatDateTime(event.starts_at)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-900">{formatPrice(event.price)}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{event.seats_available}</td>
                  <td className="px-4 py-3">
                    <AddSeatsControl event={event} onAdd={addSeats(event)} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" className="px-3 py-1.5" onClick={() => setEditing({ mode: "edit", event })}>
                        Edit
                      </Button>
                      <Button variant="ghost" className="px-3 py-1.5 text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => remove(event)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Modal title={editing.mode === "edit" ? `Edit ${editing.event.name}` : "New event"} onClose={() => setEditing(null)}>
          <EventForm
            initial={editing.mode === "edit" ? editing.event : undefined}
            onSubmit={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}
