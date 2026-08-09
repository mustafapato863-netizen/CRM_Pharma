import CredentialsProvider from "next-auth/providers/credentials";
import type { NextAuthOptions } from "next-auth";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { normalizePermissionMap } from "@/lib/permissions";

const DEFAULT_TENANT_ID = "00000000-0000-0000-0000-000000000001";

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const username = credentials?.username?.trim();
        const password = credentials?.password ?? "";

        if (!username || !password) return null;

        const user = await prisma.user.findFirst({
          where: { name: username },
          select: {
            id: true,
            name: true,
            passwordHash: true,
            permissions: true,
            isActive: true,
            isPlatformAdmin: true,
            memberships: {
              where: { status: "ACTIVE" },
              orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
              take: 1,
              select: {
                tenantId: true,
                role: true,
                branchId: true,
                roleTemplateKey: true,
                permissions: true,
                dataScope: true,
                tenant: { select: { industryProfile: true } },
              },
            },
          },
        });

        if (!user || !user.isActive) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        const membership = user.memberships[0];
        const membershipPermissions = normalizePermissionMap(membership?.permissions);
        const permissions = Object.keys(membershipPermissions).length
          ? membershipPermissions
          : normalizePermissionMap(user.permissions);

        return {
          id: user.id,
          name: user.name ?? "",
          permissions,
          isActive: true,
          isPlatformAdmin: user.isPlatformAdmin,
          tenantId: membership?.tenantId ?? DEFAULT_TENANT_ID,
          tenantRole: membership?.role ?? "VIEWER",
          branchId: membership?.branchId ?? null,
          roleTemplateKey: membership?.roleTemplateKey ?? "general.viewer",
          dataScope: membership?.dataScope ?? "TENANT",
          industryProfile: membership?.tenant.industryProfile ?? "GENERAL",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const typedUser = user as {
          id: string;
          permissions: unknown;
          isActive: boolean;
          tenantId: string;
          tenantRole: "OWNER" | "ADMIN" | "MANAGER" | "OPERATOR" | "VIEWER";
          branchId?: string | null;
          roleTemplateKey: string;
          dataScope: "TENANT" | "BRANCH";
          industryProfile: "PHARMACY" | "FOOD_MANUFACTURING" | "GENERAL_MANUFACTURING" | "WHOLESALE" | "RETAIL" | "RESTAURANT" | "GENERAL";
          isPlatformAdmin: boolean;
        };

        (token as any).id = typedUser.id;
        (token as any).permissions = typedUser.permissions;
        (token as any).isActive = typedUser.isActive;
        (token as any).tenantId = typedUser.tenantId;
        (token as any).tenantRole = typedUser.tenantRole;
        (token as any).branchId = typedUser.branchId ?? null;
        (token as any).roleTemplateKey = typedUser.roleTemplateKey;
        (token as any).dataScope = typedUser.dataScope;
        (token as any).industryProfile = typedUser.industryProfile;
        (token as any).isPlatformAdmin = typedUser.isPlatformAdmin;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token as any).id as string;
        session.user.permissions = (token as any).permissions;
        session.user.isActive = Boolean((token as any).isActive);
        session.user.tenantId = String((token as any).tenantId ?? DEFAULT_TENANT_ID);
        session.user.tenantRole = (token as any).tenantRole ?? "VIEWER";
        session.user.branchId = (token as any).branchId ?? null;
        session.user.roleTemplateKey = (token as any).roleTemplateKey ?? "general.viewer";
        session.user.dataScope = (token as any).dataScope ?? "TENANT";
        session.user.industryProfile = (token as any).industryProfile ?? "GENERAL";
        session.user.isPlatformAdmin = Boolean((token as any).isPlatformAdmin);
      }

      return session;
    },
  },
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
};

export default authOptions;
