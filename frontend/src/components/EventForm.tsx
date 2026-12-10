import { useState, type FormEvent } from "react";
import { toLocalInputValue } from "../lib/format";
import { CATEGORIES, type Category, type EventInput, type EventItem } from "../types";
import { Alert, Button, SelectField, TextField, errorText } from "./ui";

interface Props {
  initial?: EventItem;
  onSubmit: (data: EventInput) => Promise<void>;
  onCancel: () => void;
}

function initialState(event?: EventItem) {
  return {
    code: event?.code ?? "",
    name: event?.name ?? "",
    venue: event?.venue ?? "",
    category: (event?.category ?? "concert") as Category,
    starts_at: event ? toLocalInputValue(event.starts_at) : "",
    price: event ? String(event.price) : "",
    seats_available: event ? String(event.seats_available) : "",
  };
}

export function EventForm({ initial, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState(() => initialState(initial));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (field: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [field]: e.target.value }));

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        code: form.code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category,
        starts_at: new Date(form.starts_at).toISOString(),
        price: Number(form.price),
        seats_available: Number(form.seats_available),
      });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Code" required maxLength={50} value={form.code} onChange={set("code")} placeholder="ROCK-2027" />
        <SelectField label="Category" value={form.category} onChange={set("category")}>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category[0].toUpperCase() + category.slice(1)}
            </option>
          ))}
        </SelectField>
        <TextField label="Name" required className="sm:col-span-2" value={form.name} onChange={set("name")} />
        <TextField label="Venue" required className="sm:col-span-2" value={form.venue} onChange={set("venue")} />
        <TextField label="Date and time" type="datetime-local" required className="sm:col-span-2" value={form.starts_at} onChange={set("starts_at")} />
        <TextField label="Ticket price (₹)" type="number" min={0} step="0.01" required value={form.price} onChange={set("price")} />
        <TextField label="Seats available" type="number" min={0} step={1} required value={form.seats_available} onChange={set("seats_available")} />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save event"}</Button>
      </div>
    </form>
  );
}
