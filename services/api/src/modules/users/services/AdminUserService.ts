import { ApiError } from "../../../shared/errors/ApiError";
import { ErrorCode } from "../../../shared/errors/ErrorCode";

import AuditLogService from "../../audit-log/services/AuditLogService";
import { AuditAction } from "../../audit-log/types/audit-log.types";
import { RefreshTokenService } from "../../auth/services/RefreshTokenService";

import { UserRepository } from "../repositories/UserRepository";
import { UserRole, UserStatus } from "../types/user.types";
import {
  ListUsersQuery,
  UpdateUserAccessDto,
} from "../validations/AdminUserValidation";

const ADMIN_ROLES: UserRole[] = [UserRole.ADMIN, UserRole.SUPER_ADMIN];

const forbidden = (message: string) =>
  new ApiError(403, message, ErrorCode.FORBIDDEN);

export class AdminUserService {
  constructor(
    private readonly repository: UserRepository,
    private readonly refreshTokenService: RefreshTokenService,
    private readonly auditLogService: AuditLogService
  ) {}

  async listUsers(query: ListUsersQuery) {
    return this.repository.search(query);
  }

  /**
   * Changes a user's role and/or suspends or reactivates them.
   *
   * Only a super admin can touch admin accounts or hand out admin roles,
   * and nobody can change their own access. The user is signed out
   * afterwards, because their access token still carries the old role
   * until it expires.
   */
  async updateAccess(
    actorId: string,
    targetId: string,
    changes: UpdateUserAccessDto
  ) {
    if (actorId === targetId) {
      throw new ApiError(
        400,
        "You can't change your own access.",
        ErrorCode.BAD_REQUEST
      );
    }

    // Read the actor fresh: their token may predate their own demotion.
    const [actor, target] = await Promise.all([
      this.repository.findById(actorId),
      this.repository.findById(targetId),
    ]);

    if (
      !actor ||
      actor.status === UserStatus.SUSPENDED ||
      !ADMIN_ROLES.includes(actor.role)
    ) {
      throw forbidden("Access denied");
    }

    if (!target) {
      throw new ApiError(404, "User not found", ErrorCode.NOT_FOUND);
    }

    const touchesAdmin =
      ADMIN_ROLES.includes(target.role) ||
      (changes.role !== undefined && ADMIN_ROLES.includes(changes.role));

    if (touchesAdmin && actor.role !== UserRole.SUPER_ADMIN) {
      throw forbidden("Only a super admin can manage admin accounts.");
    }

    const previous = { role: target.role, status: target.status };

    const updated = await this.repository.updateAccess(targetId, changes);

    if (!updated) {
      throw new ApiError(404, "User not found", ErrorCode.NOT_FOUND);
    }

    await this.refreshTokenService.revokeAllUserSessions(targetId);

    void this.auditLogService.record({
      action: AuditAction.USER_ACCESS_CHANGED,
      actorId,
      targetId,
      metadata: {
        from: previous,
        to: { role: updated.role, status: updated.status },
      },
    });

    return updated;
  }
}
