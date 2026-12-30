import { z } from "zod";

import { UserRole, UserStatus } from "../types/user.types";

/** Parsed in the controller, so the service only ever sees these fields. */
export const ListUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(UserRole).optional(),
  status: z.enum(UserStatus).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const UpdateUserAccessSchema = z
  .object({
    role: z.enum(UserRole).optional(),
    status: z.enum([UserStatus.ACTIVE, UserStatus.SUSPENDED]).optional(),
  })
  .refine((data) => data.role || data.status, {
    message: "Provide a role or a status to change.",
  });

export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;
export type UpdateUserAccessDto = z.infer<typeof UpdateUserAccessSchema>;
