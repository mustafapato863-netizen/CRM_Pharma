"use client";

import type { ReactNode } from "react";
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Stack,
  Typography,
} from "@mui/material";
import { componentTokens, designGradients } from "@/shared/theme/tokens";

type MetricTone = "info" | "success" | "warning" | "error";

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = "info",
  emphasis = "standard",
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: ReactNode;
  tone?: MetricTone;
  emphasis?: "standard" | "featured";
}) {
  const toneVar = `--mui-palette-${tone}-main`;

  return (
    <Card
      variant="glass"
      sx={{
        minWidth: 0,
        height: "100%",
        minHeight: emphasis === "featured" ? 184 : 152,
        borderRadius: emphasis === "featured" ? componentTokens.hero.radius : componentTokens.card.radius,
        backgroundImage: emphasis === "featured" ? designGradients.heroMint : "var(--ds-gradient-panel)",
        transition: componentTokens.transition,
        "&:hover": {
          transform: emphasis === "featured" ? "translateY(-5px)" : "translateY(-3px)",
          borderColor: `color-mix(in srgb, var(${toneVar}) 38%, var(--mui-palette-divider))`,
          boxShadow: "var(--ds-elevation-raised)",
        },
      }}
    >
      <CardContent
        sx={{
          position: "relative",
          zIndex: 1,
          p: emphasis === "featured" ? 2.75 : 2.25,
          "&:last-child": { pb: emphasis === "featured" ? 2.75 : 2.25 },
        }}
      >
        <Stack
          spacing={2.5}
          sx={{ minHeight: 112, justifyContent: "space-between" }}
        >
          <Stack
            direction="row"
            spacing={2}
            sx={{
              alignItems: "flex-start",
              justifyContent: "space-between",
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  display: "block",
                  fontWeight: 800,
                  letterSpacing: "0.035em",
                  fontSize: emphasis === "featured" ? "0.8rem" : undefined,
                }}
              >
                {label}
              </Typography>
              <Typography
                variant="h4"
                sx={{
                  mt: 0.875,
                  fontWeight: 850,
                  lineHeight: 1,
                  letterSpacing: "-0.04em",
                }}
              >
                {value}
              </Typography>
            </Box>
            {icon ? (
              <Avatar
                variant="rounded"
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 1.75,
                  color: `${tone}.main`,
                  background: `linear-gradient(135deg, color-mix(in srgb, var(${toneVar}) 26%, transparent), color-mix(in srgb, var(${toneVar}) 10%, transparent))`,
                  border: `1px solid color-mix(in srgb, var(${toneVar}) 26%, transparent)`,
                  boxShadow: `0 10px 20px color-mix(in srgb, var(${toneVar}) 16%, transparent)`,
                }}
              >
                {icon}
              </Avatar>
            ) : null}
          </Stack>
          {detail ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ lineHeight: 1.55 }}
            >
              {detail}
            </Typography>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
