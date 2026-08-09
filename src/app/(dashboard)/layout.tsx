import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isAdminPermissions } from "@/lib/permissions";
import { requireTenantContext } from "@/lib/tenant-context";
import { prisma } from "@/lib/prisma";
import { ApplicationShell } from "@/components/layout/application-shell";
import { Providers } from "@/shared/providers/Providers";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  // Validate the active membership on every protected route, not only at login.
  const { tenantId } = await requireTenantContext();
  const enabledModules = await prisma.tenantModule.findMany({ where: { tenantId, enabled: true }, select: { moduleKey: true } });

  return (
    <Providers>
      <ApplicationShell
        permissions={(session.user.permissions ?? {}) as Record<string, boolean>}
        userName={session.user.name}
        isAdmin={isAdminPermissions(session.user.permissions)}
        isPlatformAdmin={Boolean(session.user.isPlatformAdmin)}
        enabledModules={enabledModules.map((module) => module.moduleKey)}
      >
        {children}
      </ApplicationShell>
    </Providers>
  );
}
