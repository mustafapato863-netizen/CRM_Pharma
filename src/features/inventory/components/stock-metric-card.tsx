"use client";

import { Box, Paper, Stack, Typography } from "@mui/material";
import type { StockMetricCardProps } from "./stock-ui.types";

export function StockMetricCard({
  label,
  value,
  hint,
  icon,
  tone,
}: StockMetricCardProps) {
  return (
    <Paper
      variant="outlined"
      sx={{
        position: "relative",
        minHeight: 92,
        p: 1.5,
        overflow: "hidden",
        bgcolor: "background.paper",
        backgroundImage: `linear-gradient(
          135deg,
          color-mix(in srgb, var(--mui-palette-${tone}-main) 10%, transparent),
          transparent 64%
        )`,
        transition:
          "transform 150ms ease, box-shadow 150ms ease, border-color 150ms ease",

        "&:hover": {
          transform: "translateY(-2px)",
          borderColor: `color-mix(in srgb, var(--mui-palette-${tone}-main) 34%, var(--mui-palette-divider))`,
          boxShadow: 2,
        },
      }}
    >
      <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
        <Box
          sx={{
            width: 38,
            height: 38,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: 1.5,
            color: `${tone}.main`,
            backgroundImage: `linear-gradient(
              135deg,
              color-mix(in srgb, var(--mui-palette-${tone}-main) 21%, transparent),
              color-mix(in srgb, var(--mui-palette-${tone}-main) 8%, transparent)
            )`,
            border: `1px solid color-mix(
              in srgb,
              var(--mui-palette-${tone}-main) 20%,
              var(--mui-palette-divider)
            )`,

            "& svg": {
              fontSize: 19,
            },
          }}
        >
          {icon}
        </Box>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            variant="body2"
            noWrap
            sx={{ fontSize: "0.78rem", fontWeight: 800 }}
          >
            {label}
          </Typography>
          <Typography
            component="h2"
            variant="h6"
            sx={{
              mt: 0.25,
              fontWeight: 900,
              lineHeight: 1,
              letterSpacing: "-0.035em",
            }}
          >
            {value}
          </Typography>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", mt: 0.35, fontSize: "0.68rem" }}
          >
            {hint}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}
