import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { EventInput, EventItem } from "../types";
import { makeEvent } from "../test/fixtures";
import { mockApi, requestsTo } from "../test/mockApi";
import { adminUser, renderApp, signInAs } from "../test/render";
import AdminEventsPage from "./AdminEventsPage";

function rowFor(name: string) {
  return screen.getByText(name).closest("tr")!;
}

function setup(extra: Parameters<typeof mockApi>[0] = {}) {
  signInAs(adminUser);
  const events: EventItem[] = [makeEvent()];
  const api = mockApi({
    "GET /api/events": () => ({ body: events }),
    ...extra,
  });
  renderApp(<AdminEventsPage />);
  return { api, events };
}

describe("AdminEventsPage", () => {
  it("lists events with their seats", async () => {
    setup();

    await screen.findByText("Rock Night");
    expect(within(rowFor("Rock Night")).getByText("20")).toBeInTheDocument();
  });

  it("creates a new event", async () => {
    const { api } = setup({
      "POST /api/events": (body) => ({ status: 201, body: { id: 5, ...(body as EventInput) } }),
    });
    await screen.findByText("Rock Night");

    await userEvent.click(screen.getByRole("button", { name: /new event/i }));
    const form = within(screen.getByRole("dialog", { name: "New event" }));
    await userEvent.type(form.getByLabelText(/code/i), "NEW-1");
    await userEvent.type(form.getByLabelText(/^name$/i), "New Show");
    await userEvent.type(form.getByLabelText(/venue/i), "Hall");
    await userEvent.type(form.getByLabelText(/date and time/i), "2099-01-01T10:00");
    await userEvent.type(form.getByLabelText(/price/i), "100");
    await userEvent.type(form.getByLabelText(/seats/i), "50");
    await userEvent.click(form.getByRole("button", { name: /save event/i }));

    expect(await screen.findByText("New Show")).toBeInTheDocument();
    expect(requestsTo(api, "POST", "/api/events")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent("Created New Show");
  });

  it("edits an existing event", async () => {
    const { api } = setup({
      "PUT /api/events/1": (body) => ({ body: { id: 1, ...(body as EventInput) } }),
    });
    await screen.findByText("Rock Night");

    await userEvent.click(within(rowFor("Rock Night")).getByRole("button", { name: /edit/i }));
    const name = screen.getByLabelText(/^name$/i);
    await userEvent.clear(name);
    await userEvent.type(name, "Rock Night Deluxe");
    await userEvent.click(screen.getByRole("button", { name: /save event/i }));

    expect(await screen.findByText("Rock Night Deluxe")).toBeInTheDocument();
    expect(requestsTo(api, "PUT", "/api/events/1")).toHaveLength(1);
  });

  it("deletes an event after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const { api } = setup({ "DELETE /api/events/1": () => ({ status: 204 }) });
    await screen.findByText("Rock Night");

    await userEvent.click(within(rowFor("Rock Night")).getByRole("button", { name: /delete/i }));

    expect(await screen.findByText(/no events yet/i)).toBeInTheDocument();
    expect(requestsTo(api, "DELETE", "/api/events/1")).toHaveLength(1);
  });

  it("adds seats to an event", async () => {
    const { api } = setup({
      "POST /api/events/1/add-seats": (body) => ({
        body: makeEvent({ seats_available: 20 + (body as { seats: number }).seats }),
      }),
    });
    await screen.findByText("Rock Night");
    const row = rowFor("Rock Night");

    await userEvent.type(within(row).getByLabelText(/seats to add/i), "15");
    await userEvent.click(within(row).getByRole("button", { name: /add seats/i }));

    expect(await within(row).findByText("35")).toBeInTheDocument();
    expect(requestsTo(api, "POST", "/api/events/1/add-seats")[0].init?.body).toBe(
      JSON.stringify({ seats: 15 }),
    );
  });

  it("shows errors from admin actions", async () => {
    setup({
      "POST /api/events/1/add-seats": () => ({
        status: 422,
        body: { detail: [{ msg: "Value error, Seats must be a whole number of at least 1" }] },
      }),
    });
    await screen.findByText("Rock Night");
    const row = rowFor("Rock Night");

    await userEvent.type(within(row).getByLabelText(/seats to add/i), "3");
    await userEvent.click(within(row).getByRole("button", { name: /add seats/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Seats must be a whole number");
  });
});
