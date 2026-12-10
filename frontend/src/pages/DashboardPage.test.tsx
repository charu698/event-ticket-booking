import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { makeEvent, makeBooking } from "../test/fixtures";
import { mockApi, requestsTo } from "../test/mockApi";
import { regularUser, renderApp, signInAs } from "../test/render";
import DashboardPage from "./DashboardPage";

const rock = makeEvent();
const pycon = makeEvent({ id: 2, code: "PYCON", name: "PyCon India", category: "conference", venue: "Convention Centre" });

describe("DashboardPage", () => {
  it("lists upcoming events", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/events": () => ({ body: [rock, pycon] }) });

    renderApp(<DashboardPage />);

    expect(await screen.findByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "PyCon India" })).toBeInTheDocument();
  });

  it("searches with the chosen filters", async () => {
    signInAs(regularUser);
    const api = mockApi({
      "GET /api/events": () => ({ body: [rock, pycon] }),
      "GET /api/events/search": () => ({ body: [pycon] }),
    });
    renderApp(<DashboardPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    await userEvent.type(screen.getByLabelText(/^name$/i), "py");
    await userEvent.selectOptions(screen.getByLabelText(/category/i), "conference");
    await userEvent.type(screen.getByLabelText(/max price/i), "3000");
    await userEvent.click(screen.getByRole("button", { name: /search/i }));

    expect(await screen.findByText("1 event found")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Rock Night" })).not.toBeInTheDocument();
    const params = requestsTo(api, "GET", "/api/events/search")[0].url.searchParams;
    expect(params.get("name")).toBe("py");
    expect(params.get("category")).toBe("conference");
    expect(params.get("max_price")).toBe("3000");
  });

  it("clears filters back to all upcoming events", async () => {
    signInAs(regularUser);
    mockApi({
      "GET /api/events": () => ({ body: [rock, pycon] }),
      "GET /api/events/search": () => ({ body: [pycon] }),
    });
    renderApp(<DashboardPage />);
    await screen.findByRole("heading", { name: "Rock Night" });
    await userEvent.type(screen.getByLabelText(/^name$/i), "py");
    await userEvent.click(screen.getByRole("button", { name: /search/i }));
    await screen.findByText("1 event found");

    await userEvent.click(screen.getByRole("button", { name: /clear/i }));

    expect(await screen.findByRole("heading", { name: "Rock Night" })).toBeInTheDocument();
    expect(screen.getByLabelText(/^name$/i)).toHaveValue("");
  });

  it("books tickets and refreshes the seat count", async () => {
    signInAs(regularUser);
    let seats = 20;
    mockApi({
      "GET /api/events": () => ({ body: [makeEvent({ seats_available: seats })] }),
      "POST /api/events/1/book": (body) => {
        seats -= (body as { tickets: number }).tickets;
        return { status: 201, body: makeBooking() };
      },
    });
    renderApp(<DashboardPage />);
    const card = (await screen.findByRole("heading", { name: "Rock Night" })).closest("article")!;

    await userEvent.click(within(card).getByRole("button", { name: /book/i }));

    expect(await screen.findByRole("status")).toHaveTextContent("Booked 1 ticket for Rock Night");
    expect(await within(card).findByText("19 seats left")).toBeInTheDocument();
  });

  it("shows booking errors from the server", async () => {
    signInAs(regularUser);
    mockApi({
      "GET /api/events": () => ({ body: [rock] }),
      "POST /api/events/1/book": () => ({ status: 400, body: { detail: "Only 0 seats are available" } }),
    });
    renderApp(<DashboardPage />);
    await screen.findByRole("heading", { name: "Rock Night" });

    await userEvent.click(screen.getByRole("button", { name: /book/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Only 0 seats are available");
  });

  it("shows an empty state when nothing matches", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/events": () => ({ body: [] }) });

    renderApp(<DashboardPage />);

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });
});
