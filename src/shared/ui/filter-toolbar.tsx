"use client";

import type { ReactNode } from "react";
import { Paper, Stack, Typography } from "@mui/material";
import { componentTokens, designGradients } from "@/shared/theme/tokens";

export function FilterToolbar({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 1.5, sm: 1.75 },
        borderRadius: componentTokens.card.radius,
        borderColor:
          "color-mix(in srgb, var(--mui-palette-primary-main) 12%, var(--mui-palette-divider))",
        bgcolor:
          "color-mix(in srgb, var(--mui-palette-background-paper) 90%, transparent)",
        backgroundImage: designGradients.panelCssVariable,
        backdropFilter: "blur(12px) saturate(116%)",
        WebkitBackdropFilter: "blur(12px) saturate(116%)",
        boxShadow: "var(--ds-elevation-raised)",
      }}
    >
      <Stack spacing={1.25}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1}
          sx={{
            justifyContent: "space-between",
            alignItems: { xs: "stretch", md: "center" },
          }}
        >
          <Typography component="h2" variant="subtitle2" sx={{ fontWeight: 800 }}>
            {title}
          </Typography>
          {subtitle ? (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          ) : null}
        </Stack>
        {children}
      </Stack>
    </Paper>
  );
}
