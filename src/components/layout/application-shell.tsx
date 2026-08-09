"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Box } from "@mui/material";
import { usePathname } from "next/navigation";
import type { PermissionMap } from "@/lib/permissions";
import { Navbar } from "./navbar";
import { Sidebar } from "./sidebar";
import { useLocale } from "@/shared/hooks/use-locale";

import { AnimatedContainer } from "@/shared/ui/animated-container";
import { surfaceRecipes } from "@/shared/theme/tokens";

const drawerWidth = 228;
const collapsedDrawerWidth = 76;
const LazyAIAssistantWidget = dynamic(
  () =>
    import("@/features/assistant/components/ai-assistant-widget").then(
      (module) => module.AIAssistantWidget,
    ),
  { ssr: false, loading: () => null },
);


type ApplicationShellProps = {
  children: ReactNode;
  permissions: PermissionMap;
  userName?: string | null;
  isAdmin: boolean;
  isPlatformAdmin: boolean;
  enabledModules: string[];
};

export function ApplicationShell({
  children,
  permissions,
  userName,
  isAdmin,
  isPlatformAdmin,
  enabledModules,
}: ApplicationShellProps) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { locale, messages } = useLocale();
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    setSidebarCollapsed(window.localStorage.getItem("pharmacy-crm:sidebar-collapsed") === "true");
  }, []);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;

    const focusMainContent = () => {
      const main = document.getElementById("main-content");
      if (!main) return;
      main.focus({ preventScroll: true });
    };

    const frame = window.requestAnimationFrame(focusMainContent);
    return () => window.cancelAnimationFrame(frame);
  }, [pathname]);


  const handleSidebarToggle = () => {
    setSidebarCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem("pharmacy-crm:sidebar-collapsed", String(next));
      return next;
    });
  };

  const activeSidebarWidth = sidebarCollapsed ? collapsedDrawerWidth : drawerWidth;
  const skipToContent =
    messages.common.skipToContent ??
    (locale === "ar" ? "تخطي إلى المحتوى الرئيسي" : "Skip to main content");

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        overflowX: "clip",
        ...surfaceRecipes.canvas,
        color: "text.primary",
        position: "relative",
        isolation: "isolate",
      }}
    >
      <Box component="a" href="#main-content" className="skip-link">
        {skipToContent}
      </Box>

      <Sidebar
        permissions={permissions}
        mobileOpen={navigationOpen}
        onMobileClose={() => setNavigationOpen(false)}
        collapsed={sidebarCollapsed}
        onToggle={handleSidebarToggle}
        width={activeSidebarWidth}
        isPlatformAdmin={isPlatformAdmin}
        enabledModules={enabledModules}
      />

      <Box
        sx={{
          minWidth: 0,
          minHeight: "100dvh",
          marginInlineStart: { lg: `${activeSidebarWidth}px` },
          transition: (theme) => theme.transitions.create("margin-inline-start", {
            duration: theme.transitions.duration.standard,
            easing: theme.transitions.easing.easeInOut,
          }),
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Navbar
          userName={userName}
          onMenuClick={() => setNavigationOpen(true)}
        />

        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{
            position: "relative",
            zIndex: 1,
            flex: 1,
            minWidth: 0,
            minHeight: {
              xs: "calc(100dvh - 56px)",
              md: "calc(100dvh - 64px)",
            },
          }}
        >
          <AnimatedContainer style={{ minHeight: "100%", width: "100%" }}>
            {children}
          </AnimatedContainer>
          <LazyAIAssistantWidget isAdmin={isAdmin} />
        </Box>
      </Box>
    </Box>
  );
}
