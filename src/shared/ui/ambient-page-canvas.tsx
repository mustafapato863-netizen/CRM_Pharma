import type { ReactNode } from "react";
import { Box } from "@mui/material";
import { surfaceRecipes } from "@/shared/theme/tokens";

export function AmbientPageCanvas({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        ...surfaceRecipes.canvas,
        position: "relative",
        isolation: "isolate",
        // The page canvas can contain long tables and drawers; never clip it
        // with a decorative radius. Individual surfaces own their clipping.
        overflow: "visible",
        "&::before": {
          content: '""',
          position: "absolute",
          insetBlockStart: -160,
          insetInlineEnd: -120,
          width: { xs: 300, md: 520 },
          height: { xs: 280, md: 420 },
          borderRadius: "50%",
          background: "color-mix(in srgb, var(--mui-palette-primary-main) 10%, transparent)",
          filter: "blur(36px)",
          pointerEvents: "none",
          zIndex: 0,
        },
        "&::after": {
          content: '""',
          position: "absolute",
          insetBlockEnd: -180,
          insetInlineStart: -120,
          width: { xs: 280, md: 460 },
          height: { xs: 220, md: 340 },
          borderRadius: "50%",
          background: "color-mix(in srgb, var(--mui-palette-secondary-main) 8%, transparent)",
          filter: "blur(38px)",
          pointerEvents: "none",
          zIndex: 0,
        },
        "& > *": { position: "relative", zIndex: 1 },
      }}
    >
      {children}
    </Box>
  );
}
