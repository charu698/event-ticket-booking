export type Category = "concert" | "conference" | "sports" | "theatre";

export const CATEGORIES: Category[] = ["concert", "conference", "sports", "theatre"];

export interface User {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  starts_at: string;
  price: number;
  seats_available: number;
}

export type EventInput = Omit<EventItem, "id">;

export interface Booking {
  id: number;
  tickets: number;
  total_price: number;
  status: "confirmed" | "cancelled";
  booked_at: string;
  event: EventItem;
}

export interface EventFilters {
  name?: string;
  venue?: string;
  category?: Category | "";
  date_from?: string;
  date_to?: string;
  min_price?: string;
  max_price?: string;
}
