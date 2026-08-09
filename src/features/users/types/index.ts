import type { PermissionMap } from "@/lib/permissions";

export type UserRow = {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  permissions: PermissionMap;
  createdAt: string;
  updatedAt: string;
  lastLogin: string | null;
  activity: string;
  sessionCount: number;
  roleLabel: string;
  membershipRole: "OWNER" | "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER";
  roleTemplateKey: string;
  dataScope: "TENANT" | "BRANCH";
  branchId: string | null;
};

export type UserPermissionKey = keyof PermissionMap;
