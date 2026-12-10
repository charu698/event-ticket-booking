import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRoutes } from "./App";
import { AuthProvider } from "./auth/AuthContext";
import { MemoryRouter } from "react-router-dom";
import { tokenStorage } from "./lib/tokenStorage";
import { mockApi } from "./test/mockApi";
import { adminUser, regularUser, signInAs } from "./test/render";

function renderAt(route: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe("App", () => {
  it("sends signed-out visitors to the login page", () => {
    renderAt("/");

    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
  });

  it("shows the dashboard and user navigation when signed in", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/events": () => ({ body: [] }) });

    renderAt("/");

    expect(await screen.findByRole("heading", { name: /upcoming events/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /manage events/i })).toBeNull();
  });

  it("shows the admin link to admins", async () => {
    signInAs(adminUser);
    mockApi({ "GET /api/events": () => ({ body: [] }) });

    renderAt("/");

    expect(await screen.findByRole("link", { name: /manage events/i })).toBeInTheDocument();
  });

  it("logs out back to the login page", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/events": () => ({ body: [] }) });
    renderAt("/");

    await userEvent.click(await screen.findByRole("button", { name: /log out/i }));

    expect(screen.getByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
    expect(tokenStorage.get()).toBeNull();
  });

  it("logs out when the session has expired", async () => {
    signInAs(regularUser);
    mockApi({ "GET /api/events": () => ({ status: 401, body: { detail: "Invalid or expired token" } }) });

    renderAt("/");

    expect(await screen.findByRole("heading", { name: /welcome back/i })).toBeInTheDocument();
  });
});
