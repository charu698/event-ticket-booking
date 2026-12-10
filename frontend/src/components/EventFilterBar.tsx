import type { FormEvent } from "react";
import { CATEGORIES, type EventFilters } from "../types";
import { Button, SelectField, TextField } from "./ui";

interface Props {
  value: EventFilters;
  onChange: (filters: EventFilters) => void;
  onSearch: () => void;
  onClear: () => void;
}

export function EventFilterBar({ value, onChange, onSearch, onClear }: Props) {
  const set = (field: keyof EventFilters) => (e: { target: { value: string } }) =>
    onChange({ ...value, [field]: e.target.value });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onSearch();
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Name" placeholder="e.g. Rock Night" value={value.name ?? ""} onChange={set("name")} />
        <TextField label="Venue" placeholder="e.g. Mumbai" value={value.venue ?? ""} onChange={set("venue")} />
        <SelectField label="Category" value={value.category ?? ""} onChange={set("category")}>
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category} className="capitalize">
              {category[0].toUpperCase() + category.slice(1)}
            </option>
          ))}
        </SelectField>
        <div className="grid grid-cols-2 gap-2">
          <TextField label="Min price" type="number" min={0} value={value.min_price ?? ""} onChange={set("min_price")} />
          <TextField label="Max price" type="number" min={0} value={value.max_price ?? ""} onChange={set("max_price")} />
        </div>
        <TextField label="From date" type="date" value={value.date_from ?? ""} onChange={set("date_from")} />
        <TextField label="To date" type="date" value={value.date_to ?? ""} onChange={set("date_to")} />
        <div className="flex items-end gap-2 sm:col-span-2">
          <Button type="submit" className="flex-1 sm:flex-none">Search</Button>
          <Button type="button" variant="secondary" onClick={onClear}>Clear</Button>
        </div>
      </div>
    </form>
  );
}
