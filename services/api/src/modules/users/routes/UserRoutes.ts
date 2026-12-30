import { Router } from "express";

import { adminUserController, userController } from "../../../container";

import { authMiddleware } from "../../../middlewares/auth.middleware";

import { authorize } from "../../../middlewares/authorize.middleware";

import { validate } from "../../../middlewares/validate.middleware";

import { UpdateProfileSchema } from "../validations/UpdateProfileValidation";

import { ChangePasswordSchema } from "../validations/ChangePasswordValidation";

import { UserRole } from "../types/user.types";

const router = Router();

router.get(
  "/",
  authMiddleware,
  authorize(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  adminUserController.list
);

router.patch(
  "/:id/access",
  authMiddleware,
  authorize(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  adminUserController.updateAccess
);

router.get(
  "/me",
  authMiddleware,
  userController.me
);

router.patch(
  "/profile",
  authMiddleware,
  validate(UpdateProfileSchema),
  userController.updateProfile
);

router.patch(
  "/password",
  authMiddleware,
  validate(ChangePasswordSchema),
  userController.changePassword
);

export default router;