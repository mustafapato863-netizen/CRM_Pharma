import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      permissions: Record<string, boolean>;
      isActive: boolean;
      tenantId: string;
      tenantRole: "OWNER" | "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER";
      branchId?: string | null;
      roleTemplateKey: string;
      dataScope: "TENANT" | "BRANCH";
      industryProfile: "PHARMACY" | "FOOD_MANUFACTURING" | "GENERAL_MANUFACTURING" | "WHOLESALE" | "RETAIL" | "RESTAURANT" | "GENERAL";
      isPlatformAdmin: boolean;
    };
  }

  interface User {
    id: string;
    permissions: Record<string, boolean>;
    isActive: boolean;
    tenantId: string;
    tenantRole: "OWNER" | "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER";
    branchId?: string | null;
    roleTemplateKey: string;
    dataScope: "TENANT" | "BRANCH";
    industryProfile: "PHARMACY" | "FOOD_MANUFACTURING" | "GENERAL_MANUFACTURING" | "WHOLESALE" | "RETAIL" | "RESTAURANT" | "GENERAL";
    isPlatformAdmin: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    permissions?: Record<string, boolean>;
    isActive?: boolean;
    tenantId?: string;
    tenantRole?: "OWNER" | "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER";
    branchId?: string | null;
    roleTemplateKey?: string;
    dataScope?: "TENANT" | "BRANCH";
    industryProfile?: "PHARMACY" | "FOOD_MANUFACTURING" | "GENERAL_MANUFACTURING" | "WHOLESALE" | "RETAIL" | "RESTAURANT" | "GENERAL";
    isPlatformAdmin?: boolean;
  }
}
