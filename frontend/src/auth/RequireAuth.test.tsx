import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { adminUser, regularUser, renderApp, signInAs } from "../test/render";
import { RequireAdmin, RequireAuth } from "./RequireAuth";

const loginRoute = { "/login": <p>Login screen</p> };

describe("route guards", () => {
  it("sends signed-out visitors to the login page", () => {
    renderApp(<RequireAuth><p>Secret</p></RequireAuth>, { extraRoutes: loginRoute });

    expect(screen.getByText("Login screen")).toBeInTheDocument();
  });

  it("shows protected content to signed-in users", () => {
    signInAs(regularUser);
    renderApp(<RequireAuth><p>Secret</p></RequireAuth>, { extraRoutes: loginRoute });

    expect(screen.getByText("Secret")).toBeInTheDocument();
  });

  it("only lets admins into admin screens", () => {
    signInAs(regularUser);
    const { unmount } = renderApp(<RequireAdmin><p>Admin area</p></RequireAdmin>, {
      route: "/admin",
      path: "/admin",
      extraRoutes: { "/": <p>Dashboard home</p> },
    });
    expect(screen.getByText("Dashboard home")).toBeInTheDocument();
    unmount();

    signInAs(adminUser);
    renderApp(<RequireAdmin><p>Admin area</p></RequireAdmin>, { route: "/admin", path: "/admin" });
    expect(screen.getByText("Admin area")).toBeInTheDocument();
  });
});
