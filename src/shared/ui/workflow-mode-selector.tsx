"use client";

import type { ReactNode } from "react";
import { Box, ButtonBase, Stack, Typography } from "@mui/material";

export type WorkflowModeOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
  icon: ReactNode;
  disabled?: boolean;
};

export function WorkflowModeSelector<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: Array<WorkflowModeOption<T>>;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <Box
      role="tablist"
      aria-label={ariaLabel}
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, minmax(0, 1fr))",
          xl: `repeat(${Math.min(options.length, 5)}, minmax(0, 1fr))`,
        },
        gap: 1,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <ButtonBase
            key={option.value}
            role="tab"
            aria-selected={selected}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            sx={{
              minHeight: option.description ? 78 : 58,
              p: 1.5,
              border: "1px solid",
              borderColor: selected ? "primary.main" : "divider",
              borderRadius: "var(--ds-radius-md)",
              bgcolor: selected ? "action.selected" : "background.paper",
              color: selected ? "primary.main" : "text.primary",
              textAlign: "start",
              justifyContent: "flex-start",
              transition: "var(--ds-motion-interactive)",
              boxShadow: selected
                ? "0 8px 22px color-mix(in srgb, var(--mui-palette-primary-main) 14%, transparent)"
                : "none",
              "&:hover": {
                borderColor: "primary.main",
                bgcolor: "action.hover",
                transform: "translateY(-1px)",
              },
              "&.Mui-disabled": { opacity: 0.42 },
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start", minWidth: 0 }}>
              <Box sx={{ display: "grid", placeItems: "center", minWidth: 28, minHeight: 28 }}>
                {option.icon}
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 850 }}>
                  {option.label}
                </Typography>
                {option.description ? (
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25 }}>
                    {option.description}
                  </Typography>
                ) : null}
              </Box>
            </Stack>
          </ButtonBase>
        );
      })}
    </Box>
  );
}
