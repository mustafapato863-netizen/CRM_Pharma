"use client";

import type { ReactNode } from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import rtlPlugin from "stylis-plugin-rtl";
import { ToastProvider } from "./ToastProvider";
import { PharmacyMuiThemeProvider } from "./MuiThemeProvider";
import { useLocale } from "@/shared/hooks/use-locale";

/**
 * App-wide provider tree.
 */
export function Providers({ children }: { children: ReactNode }) {
  const { locale } = useLocale();
  const isRtl = locale === "ar";

  return (
    <div style={{ height: "100%" }}>
      <AppRouterCacheProvider
        options={{
          key: isRtl ? "muirtl" : "mui",
          stylisPlugins: isRtl ? [rtlPlugin] : [],
        }}
      >
        <PharmacyMuiThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </PharmacyMuiThemeProvider>
      </AppRouterCacheProvider>
    </div>
  );
}
