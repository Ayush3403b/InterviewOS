import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuditAction } from "../../../modules/audit-log/types/audit-log.types";
import { AdminUserService } from "../../../modules/users/services/AdminUserService";
import { UserRole, UserStatus } from "../../../modules/users/types/user.types";
import {
  ListUsersQuerySchema,
  UpdateUserAccessSchema,
} from "../../../modules/users/validations/AdminUserValidation";

type FakeUser = { role: UserRole; status: UserStatus };

const user = (role: UserRole, status = UserStatus.ACTIVE): FakeUser => ({ role, status });

let people: Record<string, FakeUser>;
const revokeAllUserSessions = vi.fn();
const record = vi.fn();
const updateAccess = vi.fn(async (id: string, changes: Partial<FakeUser>) => ({
  ...people[id],
  ...changes,
}));

const service = new AdminUserService(
  { findById: async (id: string) => people[id] ?? null, updateAccess } as never,
  { revokeAllUserSessions } as never,
  { record } as never
);

beforeEach(() => {
  vi.clearAllMocks();
  people = {
    boss: user(UserRole.SUPER_ADMIN),
    admin: user(UserRole.ADMIN),
    otherAdmin: user(UserRole.ADMIN),
    student: user(UserRole.STUDENT),
  };
});

describe("AdminUserService.updateAccess", () => {
  it("changes a role, signs the user out and records who did it", async () => {
    const result = await service.updateAccess("admin", "student", {
      role: UserRole.RECRUITER,
    });

    expect(result.role).toBe(UserRole.RECRUITER);
    expect(revokeAllUserSessions).toHaveBeenCalledWith("student");
    expect(record).toHaveBeenCalledWith({
      action: AuditAction.USER_ACCESS_CHANGED,
      actorId: "admin",
      targetId: "student",
      metadata: {
        from: { role: UserRole.STUDENT, status: UserStatus.ACTIVE },
        to: { role: UserRole.RECRUITER, status: UserStatus.ACTIVE },
      },
    });
  });

  it.each([
    ["promoting someone to admin", "student", { role: UserRole.ADMIN }],
    ["promoting someone to super admin", "student", { role: UserRole.SUPER_ADMIN }],
    ["demoting another admin", "otherAdmin", { role: UserRole.STUDENT }],
    ["suspending a super admin", "boss", { status: UserStatus.SUSPENDED as const }],
  ])("stops a regular admin from %s", async (_name, target, changes) => {
    await expect(service.updateAccess("admin", target, changes)).rejects.toMatchObject({
      statusCode: 403,
    });
    expect(updateAccess).not.toHaveBeenCalled();
  });

  it("lets a super admin manage admins", async () => {
    await service.updateAccess("boss", "admin", { status: UserStatus.SUSPENDED });
    expect(updateAccess).toHaveBeenCalled();
  });

  it("never lets anyone change their own access", async () => {
    await expect(
      service.updateAccess("boss", "boss", { role: UserRole.STUDENT })
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it.each([user(UserRole.STUDENT), user(UserRole.ADMIN, UserStatus.SUSPENDED)])(
    "rejects an actor whose token outlived their admin access",
    async (current) => {
      people.admin = current;
      await expect(
        service.updateAccess("admin", "student", { role: UserRole.RECRUITER })
      ).rejects.toMatchObject({ statusCode: 403 });
      expect(updateAccess).not.toHaveBeenCalled();
    }
  );
});

describe("admin user validation", () => {
  it("drops fields other than role and status", () => {
    expect(
      UpdateUserAccessSchema.parse({ role: "recruiter", password: "x", isEmailVerified: true })
    ).toEqual({ role: "recruiter" });
  });

  it("rejects empty changes, unknown roles and query objects", () => {
    expect(UpdateUserAccessSchema.safeParse({}).success).toBe(false);
    expect(UpdateUserAccessSchema.safeParse({ role: "owner" }).success).toBe(false);
    expect(ListUsersQuerySchema.safeParse({ role: { $ne: "x" } }).success).toBe(false);
    expect(ListUsersQuerySchema.safeParse({ limit: "5000" }).success).toBe(false);
  });
});
