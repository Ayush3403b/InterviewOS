import { describe, expect, it, vi } from "vitest";

vi.mock("../../../config/env", () => ({
  env: { JWT_SECRET: "test-secret-test-secret-test-secret", JWT_EXPIRES_IN: "15m" },
}));

import { AuthService } from "../../../modules/auth/services/AuthService";
import { UserRole, UserStatus } from "../../../modules/users/types/user.types";
import { PasswordService } from "../../../shared/security/PasswordService";

async function setup(status: UserStatus) {
  const user = {
    id: "user-1",
    email: "a@example.com",
    password: await PasswordService.hash("Passw0rd!"),
    role: UserRole.STUDENT,
    status,
    isEmailVerified: true,
  };
  const tokens = {
    generateToken: () => "refresh",
    createSession: vi.fn(),
    revokeSession: vi.fn(),
    findActiveSession: async () => ({ userId: "user-1" }),
  };
  const service = new AuthService(
    {
      getUserByEmail: async () => user,
      getUserById: async () => user,
      updateLastLogin: async () => user,
    } as never,
    tokens as never,
    {} as never
  );

  return { service, tokens };
}

const credentials = { email: "a@example.com", password: "Passw0rd!" };

describe("AuthService with a suspended user", () => {
  it("refuses login and token refresh without issuing a session", async () => {
    const { service, tokens } = await setup(UserStatus.SUSPENDED);

    await expect(service.login(credentials)).rejects.toMatchObject({ statusCode: 403 });
    await expect(service.refreshToken({ refreshToken: "x" })).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(tokens.createSession).not.toHaveBeenCalled();
  });

  it("still lets active users in", async () => {
    const { service } = await setup(UserStatus.ACTIVE);

    await expect(service.login(credentials)).resolves.toHaveProperty("accessToken");
    await expect(service.refreshToken({ refreshToken: "x" })).resolves.toHaveProperty(
      "accessToken"
    );
  });
});
