import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it } from "vitest";

import { useAuthStore } from "../../features/auth/store";
import { PublicOnlyRoute } from "../PublicOnlyRoute";

afterEach(() => useAuthStore.getState().clearSession());

it.each([
  [{ from: "/app/take/ABCD1234" }, "test"],
  [undefined, "dashboard"],
])("after signing in with state %o, shows: %s", (state, expected) => {
  render(
    <MemoryRouter initialEntries={[{ pathname: "/login", state }]}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<p>login</p>} />
        </Route>
        <Route path="/app" element={<p>dashboard</p>} />
        <Route path="/app/take/:code" element={<p>test</p>} />
      </Routes>
    </MemoryRouter>
  );
  expect(screen.getByText("login")).toBeTruthy();

  act(() =>
    useAuthStore.getState().setSession(
      {
        id: "1",
        firstName: "Test",
        lastName: "User",
        email: "t@example.com",
        role: "student",
        isEmailVerified: true,
      },
      "access",
      "refresh"
    )
  );
  expect(screen.getByText(expected)).toBeTruthy();
});
