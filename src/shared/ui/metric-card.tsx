"use client";

import type { ReactNode } from "react";
import {
  Avatar,
  Box,
  Card,
  CardContent,
  Chip,
  Stack,
  Typography,
} from "@mui/material";
import { componentTokens, designGradients } from "@/shared/theme/tokens";

type MetricTone = "info" | "success" | "warning" | "error" | "primary";

export function MetricCard({
  label,
  value,
  detail,
  icon,
  tone = "info",
  emphasis = "standard",
  trend,
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: ReactNode;
  tone?: MetricTone;
  emphasis?: "standard" | "featured";
  trend?: {
    value: string;
    direction: "up" | "down" | "neutral";
  };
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
        backgroundImage: emphasis === "featured" ? designGradients.heroMint : "none",
        backgroundColor: "background.paper",
        transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: "var(--ds-elevation-raised)",
        "&:hover": {
          transform: emphasis === "featured" ? "translateY(-5px)" : "translateY(-3px)",
          borderColor: `color-mix(in srgb, var(${toneVar}) 42%, var(--mui-palette-divider))`,
          boxShadow: "var(--ds-elevation-sticky)",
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
          spacing={2}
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
                  textTransform: "uppercase",
                }}
              >
                {label}
              </Typography>
              <Stack direction="row" spacing={1.5} sx={{ mt: 0.875, alignItems: "baseline" }}>
                <Typography
                  variant="h4"
                  component="h2"
                  sx={{
                    fontWeight: 850,
                    lineHeight: 1,
                    letterSpacing: "-0.04em",
                  }}
                >
                  {value}
                </Typography>

                {trend ? (
                  <Chip
                    label={trend.value}
                    size="small"
                    color={trend.direction === "up" ? "success" : trend.direction === "down" ? "error" : "default"}
                    sx={{
                      height: 20,
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      borderRadius: 1.5,
                    }}
                  />
                ) : null}
              </Stack>
            </Box>

            {icon ? (
              <Avatar
                variant="rounded"
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  color: `${tone}.main`,
                  background: `linear-gradient(135deg, color-mix(in srgb, var(${toneVar}) 26%, transparent), color-mix(in srgb, var(${toneVar}) 10%, transparent))`,
                  border: `1px solid color-mix(in srgb, var(${toneVar}) 28%, transparent)`,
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
              sx={{ lineHeight: 1.55, fontWeight: 500 }}
            >
              {detail}
            </Typography>
          ) : null}
        </Stack>
      </CardContent>
    </Card>
  );
}
