import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { tokenStorage } from "../lib/tokenStorage";
import { mockApi, requestsTo } from "../test/mockApi";
import { regularUser, renderApp } from "../test/render";
import LoginPage from "./LoginPage";

const home = { "/": <p>Dashboard home</p> };

describe("LoginPage", () => {
  it("logs in, stores the token and goes to the dashboard", async () => {
    const api = mockApi({
      "POST /api/auth/login": () => ({
        body: { access_token: "jwt-token", token_type: "bearer", user: regularUser },
      }),
    });
    renderApp(<LoginPage />, { route: "/login", path: "/login", extraRoutes: home });

    await userEvent.type(screen.getByLabelText(/email/i), "asha@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "secret123");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Dashboard home")).toBeInTheDocument();
    expect(tokenStorage.get()).toBe("jwt-token");
    expect(requestsTo(api, "POST", "/api/auth/login")[0].init?.body).toBe(
      JSON.stringify({ email: "asha@example.com", password: "secret123" }),
    );
  });

  it("shows the server error when credentials are wrong", async () => {
    mockApi({
      "POST /api/auth/login": () => ({ status: 401, body: { detail: "Invalid email or password" } }),
    });
    renderApp(<LoginPage />, { route: "/login", path: "/login", extraRoutes: home });

    await userEvent.type(screen.getByLabelText(/email/i), "asha@example.com");
    await userEvent.type(screen.getByLabelText(/password/i), "nope123");
    await userEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
    expect(tokenStorage.get()).toBeNull();
  });
});
