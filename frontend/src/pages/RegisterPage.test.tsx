import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tokenStorage } from "../lib/tokenStorage";
import { mockApi, requestsTo } from "../test/mockApi";
import { regularUser, renderApp } from "../test/render";
import RegisterPage from "./RegisterPage";

describe("RegisterPage", () => {
  it("creates the account, signs in and opens the dashboard", async () => {
    const api = mockApi({
      "POST /api/auth/register": () => ({ status: 201, body: regularUser }),
      "POST /api/auth/login": () => ({
        body: { access_token: "jwt-token", token_type: "bearer", user: regularUser },
      }),
    });
    renderApp(<RegisterPage />, {
      route: "/register",
      path: "/register",
      extraRoutes: { "/": <p>Dashboard home</p> },
    });

    await userEvent.type(screen.getByLabelText(/name/i), "Asha");
    await userEvent.type(screen.getByLabelText(/email/i), "asha@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "secret123");
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText("Dashboard home")).toBeInTheDocument();
    expect(tokenStorage.get()).toBe("jwt-token");
    expect(requestsTo(api, "POST", "/api/auth/register")).toHaveLength(1);
  });

  it("shows why registration failed", async () => {
    mockApi({
      "POST /api/auth/register": () => ({
        status: 409,
        body: { detail: "Email is already registered" },
      }),
    });
    renderApp(<RegisterPage />, { route: "/register", path: "/register" });

    await userEvent.type(screen.getByLabelText(/name/i), "Asha");
    await userEvent.type(screen.getByLabelText(/email/i), "asha@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "secret123");
    await userEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email is already registered");
  });
});
