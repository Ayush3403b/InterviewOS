import { Response } from "express";
import { Types } from "mongoose";
import { ZodType } from "zod";

import { ApiError } from "../../../shared/errors/ApiError";
import { ErrorCode } from "../../../shared/errors/ErrorCode";
import { BaseController } from "../../../shared/http/BaseController";
import { AuthenticatedRequest } from "../../../shared/security/AuthenticatedRequest";

import { UserResponseMapper } from "../responses/UserResponseMapper";
import { AdminUserService } from "../services/AdminUserService";
import {
  ListUsersQuerySchema,
  UpdateUserAccessSchema,
} from "../validations/AdminUserValidation";

function parse<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ApiError(
      400,
      result.error.issues[0]?.message ?? "Validation Failed",
      ErrorCode.BAD_REQUEST
    );
  }

  return result.data;
}

/** Access control lives in UserRoutes.ts (admin/super_admin only). */
export default class AdminUserController extends BaseController {
  constructor(private readonly service: AdminUserService) {
    super();
  }

  public list = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<Response> => {
    const query = parse(ListUsersQuerySchema, req.query);
    const { users, total } = await this.service.listUsers(query);

    return this.ok(res, "Users fetched.", {
      users: users.map((user) => UserResponseMapper.toResponse(user)),
      total,
      page: query.page,
      limit: query.limit,
    });
  };

  public updateAccess = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<Response> => {
    const targetId = String(req.params.id);

    if (!Types.ObjectId.isValid(targetId)) {
      throw new ApiError(400, "Invalid user id.", ErrorCode.BAD_REQUEST);
    }

    const user = await this.service.updateAccess(
      req.user!.sub,
      targetId,
      parse(UpdateUserAccessSchema, req.body)
    );

    return this.ok(
      res,
      "User access updated.",
      UserResponseMapper.toResponse(user)
    );
  };
}
