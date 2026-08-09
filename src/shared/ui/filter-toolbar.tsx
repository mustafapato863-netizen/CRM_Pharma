"use client";

import { useId, type ReactNode } from "react";
import { Box, Chip, Paper, Stack, Typography } from "@mui/material";
import { FilterAltOutlined } from "@mui/icons-material";
import { componentTokens } from "@/shared/theme/tokens";

export function FilterToolbar({
  title,
  subtitle,
  resultSummary,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  resultSummary?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <Paper
      component="section"
      aria-labelledby={titleId}
      variant="outlined"
      sx={{
        borderRadius: componentTokens.filter.radius,
        borderColor:
          "color-mix(in srgb, var(--mui-palette-primary-main) 12%, var(--mui-palette-divider))",
        bgcolor: "background.paper",
        backgroundImage: "none",
        backdropFilter: "none",
        WebkitBackdropFilter: "none",
        boxShadow: "var(--ds-elevation-raised)",
      }}
    >
      <Stack>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1.25}
          sx={{
            justifyContent: "space-between",
            alignItems: { xs: "stretch", md: "center" },
            px: { xs: 1.75, sm: 2.25 },
            py: 1.5,
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start", minWidth: 0 }}>
            <Box
              sx={{
                width: 34,
                height: 34,
                flex: "0 0 auto",
                display: "grid",
                placeItems: "center",
                borderRadius: "var(--ds-radius-sm)",
                bgcolor: "action.selected",
                color: "primary.main",
              }}
            >
              <FilterAltOutlined fontSize="small" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Typography id={titleId} component="h2" variant="subtitle2" sx={{ fontWeight: 850 }}>
                  {title}
                </Typography>
                {resultSummary ? <Chip size="small" variant="outlined" label={resultSummary} /> : null}
              </Stack>
              {subtitle ? (
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25 }}>
                  {subtitle}
                </Typography>
              ) : null}
            </Box>
          </Stack>
          {actions ? (
            <Stack direction="row" spacing={1} useFlexGap sx={{ justifyContent: "flex-end", flexWrap: "wrap" }}>
              {actions}
            </Stack>
          ) : null}
        </Stack>
        <Box role="search" sx={{ p: { xs: 1.75, sm: 2.25 } }}>
          {children}
        </Box>
      </Stack>
    </Paper>
  );
}
