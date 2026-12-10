import type { Booking, EventFilters, EventInput, EventItem, User } from "../types";
import { apiRequest, buildQuery } from "./client";

export interface LoginResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const authApi = {
  register: (name: string, email: string, password: string) =>
    apiRequest<User>("/api/auth/register", { method: "POST", body: { name, email, password } }),
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>("/api/auth/login", { method: "POST", body: { email, password } }),
};

export const eventsApi = {
  listUpcoming: () => apiRequest<EventItem[]>("/api/events"),
  search: (filters: EventFilters) =>
    apiRequest<EventItem[]>(`/api/events/search${buildQuery({ ...filters })}`),
  create: (data: EventInput) => apiRequest<EventItem>("/api/events", { method: "POST", body: data }),
  update: (id: number, data: EventInput) =>
    apiRequest<EventItem>(`/api/events/${id}`, { method: "PUT", body: data }),
  remove: (id: number) => apiRequest<void>(`/api/events/${id}`, { method: "DELETE" }),
  addSeats: (id: number, seats: number) =>
    apiRequest<EventItem>(`/api/events/${id}/add-seats`, { method: "POST", body: { seats } }),
};

export const bookingsApi = {
  book: (eventId: number, tickets: number) =>
    apiRequest<Booking>(`/api/events/${eventId}/book`, { method: "POST", body: { tickets } }),
  mine: () => apiRequest<Booking[]>("/api/bookings/me"),
  cancel: (bookingId: number) =>
    apiRequest<Booking>(`/api/bookings/${bookingId}/cancel`, { method: "POST" }),
};
