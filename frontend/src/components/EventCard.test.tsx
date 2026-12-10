import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEvent } from "../test/fixtures";
import { EventCard } from "./EventCard";

describe("EventCard", () => {
  it("shows the event details", () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByText("Arena Hall")).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText("₹1,499")).toBeInTheDocument();
    expect(screen.getByText("20 seats left")).toBeInTheDocument();
  });

  it("books the chosen number of tickets", async () => {
    const onBook = vi.fn().mockResolvedValue(undefined);
    render(<EventCard event={makeEvent()} onBook={onBook} />);

    const tickets = screen.getByLabelText(/tickets/i);
    await userEvent.clear(tickets);
    await userEvent.type(tickets, "3");
    await userEvent.click(screen.getByRole("button", { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), 3);
  });

  it("limits the ticket count to the seats available", () => {
    render(<EventCard event={makeEvent({ seats_available: 4 })} onBook={vi.fn()} />);

    expect(screen.getByLabelText(/tickets/i)).toHaveAttribute("max", "4");
    expect(screen.getByLabelText(/tickets/i)).toHaveAttribute("min", "1");
  });

  it("disables booking when the event is sold out", () => {
    render(<EventCard event={makeEvent({ seats_available: 0 })} onBook={vi.fn()} />);

    expect(screen.getByRole("button", { name: /sold out/i })).toBeDisabled();
  });

  it("disables booking once the event has started", () => {
    render(
      <EventCard event={makeEvent({ starts_at: "2020-01-01T10:00:00Z" })} onBook={vi.fn()} />,
    );

    expect(screen.getByRole("button", { name: /event has started/i })).toBeDisabled();
  });

  it("disables booking for an invalid ticket count", async () => {
    render(<EventCard event={makeEvent({ seats_available: 4 })} onBook={vi.fn()} />);

    const tickets = screen.getByLabelText(/tickets/i);
    await userEvent.clear(tickets);
    await userEvent.type(tickets, "9");

    expect(screen.getByRole("button", { name: /book/i })).toBeDisabled();
  });
});
