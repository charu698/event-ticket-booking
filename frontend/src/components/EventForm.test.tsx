import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeEvent } from "../test/fixtures";
import { EventForm } from "./EventForm";

describe("EventForm", () => {
  it("submits typed values with numbers and an ISO date", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventForm onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/code/i), "JAZZ-1");
    await userEvent.type(screen.getByLabelText(/^name$/i), "Jazz Evening");
    await userEvent.type(screen.getByLabelText(/venue/i), "Blue Room");
    await userEvent.selectOptions(screen.getByLabelText(/category/i), "concert");
    await userEvent.type(screen.getByLabelText(/date and time/i), "2027-06-01T20:00");
    await userEvent.type(screen.getByLabelText(/price/i), "750.5");
    await userEvent.type(screen.getByLabelText(/seats/i), "80");
    await userEvent.click(screen.getByRole("button", { name: /save event/i }));

    expect(onSubmit).toHaveBeenCalledWith({
      code: "JAZZ-1",
      name: "Jazz Evening",
      venue: "Blue Room",
      category: "concert",
      starts_at: new Date("2027-06-01T20:00").toISOString(),
      price: 750.5,
      seats_available: 80,
    });
  });

  it("is prefilled when editing an event", () => {
    render(<EventForm initial={makeEvent()} onSubmit={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByLabelText(/code/i)).toHaveValue("ROCK-2027");
    expect(screen.getByLabelText(/^name$/i)).toHaveValue("Rock Night");
    expect(screen.getByLabelText(/price/i)).toHaveValue(1499);
    expect(screen.getByLabelText(/seats/i)).toHaveValue(20);
  });

  it("shows the error when saving fails", async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error("Event code 'ROCK-2027' is already in use"));
    render(<EventForm initial={makeEvent()} onSubmit={onSubmit} onCancel={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: /save event/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("already in use");
  });
});
