import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";

import { useAuthStore } from "../../features/auth/store";
import type { UserRole } from "../../features/auth/types";
import { ProtectedRoute } from "../ProtectedRoute";
import { WORKSPACE_NAV, workspaceForRole } from "../roles";

function signIn(role: UserRole) {
  useAuthStore.getState().setSession(
    {
      id: "1",
      firstName: "Test",
      lastName: "User",
      email: "t@example.com",
      role,
      isEmailVerified: true,
    },
    "access",
    "refresh"
  );
}

function openUsersPage() {
  render(
    <MemoryRouter initialEntries={["/app/users"]}>
      <Routes>
        <Route path="/login" element={<p>login</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<p>dashboard</p>} />
        </Route>
        <Route element={<ProtectedRoute allow={["admin"]} />}>
          <Route path="/app/users" element={<p>users</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

afterEach(() => useAuthStore.getState().clearSession());

describe("role access", () => {
  it.each<[UserRole, string]>([
    ["student", "dashboard"],
    ["recruiter", "dashboard"],
    ["faculty", "dashboard"],
    ["admin", "users"],
    ["super_admin", "users"],
  ])("%s opening an admin page sees: %s", (role, expected) => {
    signIn(role);
    openUsersPage();
    expect(screen.getByText(expected)).toBeTruthy();
  });

  it("sends signed-out visitors to login", () => {
    openUsersPage();
    expect(screen.getByText("login")).toBeTruthy();
  });

  it("only offers user management to admins", () => {
    const hasUsers = (role: UserRole) =>
      WORKSPACE_NAV[workspaceForRole(role)].some((item) => item.to === "/app/users");

    expect(hasUsers("admin")).toBe(true);
    expect(hasUsers("recruiter")).toBe(false);
    expect(hasUsers("student")).toBe(false);
  });

  it("treats an unknown role as a student", () => {
    expect(workspaceForRole("institution" as UserRole)).toBe("student");
    expect(workspaceForRole(undefined)).toBe("student");
  });
});
