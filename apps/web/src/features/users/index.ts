import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "../../lib/apiClient";
import type { UserRole } from "../auth/types";

export type UserStatus = "active" | "inactive" | "suspended";

/** Mirrors UserResponse on the API. */
export interface ManagedUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
  createdAt: string;
}

export interface UserFilters {
  search?: string;
  role?: UserRole;
  status?: UserStatus;
  page: number;
}

export interface UserList {
  users: ManagedUser[];
  total: number;
  page: number;
  limit: number;
}

export interface AccessChange {
  id: string;
  role?: UserRole;
  status?: "active" | "suspended";
}

/** Mirrors GET /api/v1/users. */
export function useUsers(filters: UserFilters) {
  return useQuery({
    queryKey: ["users", filters],
    queryFn: async () =>
      (await apiClient.get<{ data: UserList }>("/users", { params: filters })).data.data,
    placeholderData: keepPreviousData,
  });
}

/** Mirrors PATCH /api/v1/users/:id/access. */
export function useUpdateUserAccess() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...changes }: AccessChange) =>
      apiClient.patch(`/users/${id}/access`, changes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", "admin"] });
    },
  });
}
