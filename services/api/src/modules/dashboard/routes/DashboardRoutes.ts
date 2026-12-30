import { Router } from "express";

import { dashboardController } from "../../../container";

import { authMiddleware } from "../../../middlewares/auth.middleware";
import { authorize } from "../../../middlewares/authorize.middleware";

import { TEST_AUTHOR_ROLES } from "../../mcq-test/services/testAccess";
import { UserRole } from "../../users/types/user.types";

const router = Router();

/** Students use /interview-sessions statistics - their dashboard predates this module. */
router.get(
  "/recruiter",
  authMiddleware,
  authorize(...TEST_AUTHOR_ROLES),
  dashboardController.recruiter
);

router.get(
  "/admin",
  authMiddleware,
  authorize(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  dashboardController.admin
);

export default router;
