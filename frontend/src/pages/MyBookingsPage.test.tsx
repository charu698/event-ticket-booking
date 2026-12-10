import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeBooking, makeEvent } from "../test/fixtures";
import { mockApi, requestsTo } from "../test/mockApi";
import { regularUser, renderApp, signInAs } from "../test/render";
import MyBookingsPage from "./MyBookingsPage";

const upcoming = makeBooking({ id: 10 });
const cancelled = makeBooking({
  id: 11,
  status: "cancelled",
  event: makeEvent({ id: 2, name: "Hamlet", category: "theatre" }),
});
const past = makeBooking({
  id: 12,
  event: makeEvent({ id: 3, name: "Old Show", starts_at: "2020-01-01T10:00:00Z" }),
});

function rowFor(name: string) {
  return screen.getByRole("heading", { name }).closest("li")!;
}

describe("MyBookingsPage", () => {
  it("lists my bookings with tickets, total and status", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/bookings/me": () => ({ body: [upcoming, cancelled] }) });

    renderApp(<MyBookingsPage />);

    await screen.findByRole("heading", { name: "Rock Night" });
    const row = rowFor("Rock Night");
    expect(within(row).getByText("2 tickets")).toBeInTheDocument();
    expect(within(row).getByText("₹2,998")).toBeInTheDocument();
    expect(within(row).getByText(/confirmed/i)).toBeInTheDocument();
    expect(within(rowFor("Hamlet")).getByText(/cancelled/i)).toBeInTheDocument();
  });

  it("only offers Cancel where cancelling is still allowed", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/bookings/me": () => ({ body: [upcoming, cancelled, past] }) });

    renderApp(<MyBookingsPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    expect(within(rowFor("Rock Night")).getByRole("button", { name: /cancel/i })).toBeEnabled();
    expect(within(rowFor("Hamlet")).queryByRole("button", { name: /cancel/i })).toBeNull();
    expect(within(rowFor("Old Show")).queryByRole("button", { name: /cancel/i })).toBeNull();
  });

  it("cancels a booking after confirmation", async () => {
    signInAs(regularUser);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const api = mockApi({
      "GET /api/bookings/me": () => ({ body: [upcoming] }),
      "POST /api/bookings/10/cancel": () => ({ body: { ...upcoming, status: "cancelled" } }),
    });
    renderApp(<MyBookingsPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(await within(rowFor("Rock Night")).findByText(/cancelled/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /cancel/i })).toBeNull();
    expect(requestsTo(api, "POST", "/api/bookings/10/cancel")).toHaveLength(1);
  });

  it("does nothing when the confirmation is dismissed", async () => {
    signInAs(regularUser);
    vi.spyOn(window, "confirm").mockReturnValue(false);
    const api = mockApi({ "GET /api/bookings/me": () => ({ body: [upcoming] }) });
    renderApp(<MyBookingsPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(requestsTo(api, "POST", "/api/bookings/10/cancel")).toHaveLength(0);
  });

  it("shows cancellation errors", async () => {
    signInAs(regularUser);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    mockApi({
      "GET /api/bookings/me": () => ({ body: [upcoming] }),
      "POST /api/bookings/10/cancel": () => ({
        status: 400,
        body: { detail: "Bookings cannot be cancelled after the event has started" },
      }),
    });
    renderApp(<MyBookingsPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    await userEvent.click(screen.getByRole("button", { name: /cancel/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("cannot be cancelled");
  });

  it("shows an empty state", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/bookings/me": () => ({ body: [] }) });

    renderApp(<MyBookingsPage />);

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
