import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../auth/AuthContext";
import { tokenStorage } from "../lib/tokenStorage";
import type { User } from "../types";

export const regularUser: User = { id: 1, name: "Asha", email: "asha@example.com", is_admin: false };
export const adminUser: User = { id: 2, name: "Admin", email: "admin@example.com", is_admin: true };

export function signInAs(user: User) {
  tokenStorage.set("test-token");
  tokenStorage.setUserJson(JSON.stringify(user));
}

interface Options {
  route?: string;
  path?: string;
  extraRoutes?: Record<string, ReactElement>;
}

export function renderApp(ui: ReactElement, { route = "/", path = "/", extraRoutes = {} }: Options = {}) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[route]}>
        <Routes>
          <Route path={path} element={ui} />
          {Object.entries(extraRoutes).map(([routePath, element]) => (
            <Route key={routePath} path={routePath} element={element} />
          ))}
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}
