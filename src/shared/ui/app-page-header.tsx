"use client";

import type { ReactNode } from "react";
import {
  Box,
  Breadcrumbs,
  Link as MuiLink,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { componentTokens, designGradients } from "@/shared/theme/tokens";

export function AppPageHeader({
  title,
  description,
  action,
  breadcrumbs,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}) {
  return (
    <Paper
      component="header"
      variant="outlined"
      sx={{
        p: { xs: 1.75, sm: 2, md: 2.25 },
        borderRadius: componentTokens.card.radius,
        borderColor:
          "color-mix(in srgb, var(--mui-palette-primary-main) 16%, var(--mui-palette-divider))",
        bgcolor:
          "color-mix(in srgb, var(--mui-palette-background-paper) 82%, transparent)",
        backgroundImage: designGradients.panelCssVariable,
        backdropFilter: "blur(16px) saturate(126%)",
        WebkitBackdropFilter: "blur(16px) saturate(126%)",
        boxShadow: "var(--ds-elevation-raised)",
        position: "relative",
        overflow: "hidden",
        "&::before": {
          content: '""',
          position: "absolute",
          insetInlineEnd: -80,
          insetBlockStart: -110,
          width: 260,
          height: 220,
          borderRadius: "50%",
          background: "color-mix(in srgb, var(--mui-palette-primary-main) 15%, transparent)",
          filter: "blur(26px)",
          pointerEvents: "none",
        },
        "& > *": { position: "relative", zIndex: 1 },
      }}
    >
      <Stack spacing={1.25}>
        {breadcrumbs?.length ? (
          <Breadcrumbs sx={{ color: "text.secondary" }}>
            {breadcrumbs.map((crumb) =>
              crumb.href ? (
                <MuiLink
                  key={crumb.label}
                  href={crumb.href}
                  underline="hover"
                  color="inherit"
                >
                  {crumb.label}
                </MuiLink>
              ) : (
                <Typography
                  key={crumb.label}
                  variant="body2"
                  color="text.secondary"
                >
                  {crumb.label}
                </Typography>
              ),
            )}
          </Breadcrumbs>
        ) : null}
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.25}
            sx={{
              justifyContent: "space-between",
              alignItems: { xs: "stretch", md: "center" },
              minWidth: 0,
            }}
          >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h5"
              component="h1"
              sx={{ fontWeight: 850, letterSpacing: "-0.03em" }}
            >
              {title}
            </Typography>
            {description ? (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.5, maxWidth: 760 }}
              >
                {description}
              </Typography>
            ) : null}
          </Box>
          {action ? <Box sx={{ minWidth: 0, maxWidth: "100%" }}>{action}</Box> : null}
        </Stack>
      </Stack>
    </Paper>
  );
}
