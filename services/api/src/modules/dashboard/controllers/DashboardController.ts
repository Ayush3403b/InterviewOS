import { Response } from "express";

import { BaseController } from "../../../shared/http/BaseController";
import { AuthenticatedRequest } from "../../../shared/security/AuthenticatedRequest";

import { DashboardRepository } from "../repositories/DashboardRepository";

/** Access control lives in DashboardRoutes.ts. */
export default class DashboardController extends BaseController {
  constructor(private readonly repository: DashboardRepository) {
    super();
  }

  public recruiter = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<Response> =>
    this.ok(
      res,
      "Recruiter overview fetched.",
      await this.repository.getRecruiterOverview(req.user!.sub)
    );

  public admin = async (
    _req: AuthenticatedRequest,
    res: Response
  ): Promise<Response> =>
    this.ok(
      res,
      "Admin overview fetched.",
      await this.repository.getAdminOverview()
    );
}
