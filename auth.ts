import CredentialsProvider from "next-auth/providers/credentials";
import type { NextAuthOptions } from "next-auth";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";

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
              select: { tenantId: true, role: true, branchId: true },
            },
          },
        });

        if (!user || !user.isActive) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        const permissions =
          user.permissions && typeof user.permissions === "object"
            ? (user.permissions as Record<string, boolean>)
            : {};

        return {
          id: user.id,
          name: user.name ?? "",
          permissions,
          isActive: true,
          isPlatformAdmin: user.isPlatformAdmin,
          tenantId: user.memberships[0]?.tenantId ?? DEFAULT_TENANT_ID,
          tenantRole: user.memberships[0]?.role ?? "VIEWER",
          branchId: user.memberships[0]?.branchId ?? null,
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
          isPlatformAdmin: boolean;
        };

        (token as any).id = typedUser.id;
        (token as any).permissions = typedUser.permissions;
        (token as any).isActive = typedUser.isActive;
        (token as any).tenantId = typedUser.tenantId;
        (token as any).tenantRole = typedUser.tenantRole;
        (token as any).branchId = typedUser.branchId ?? null;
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
        session.user.isPlatformAdmin = Boolean((token as any).isPlatformAdmin);
      }

      return session;
    },
  },
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
};

export default authOptions;
