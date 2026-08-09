import type { ReactNode } from "react";
import { Box, type BoxProps } from "@mui/material";

export function ControlGrid({
  children,
  columns = { xs: 1, sm: 2, lg: 4 },
  sx,
  ...props
}: Omit<BoxProps, "children"> & {
  children: ReactNode;
  columns?: { xs?: number; sm?: number; md?: number; lg?: number; xl?: number };
}) {
  const template = Object.fromEntries(
    Object.entries(columns).map(([breakpoint, count]) => [
      breakpoint,
      `repeat(${count}, minmax(0, 1fr))`,
    ]),
  );

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: template,
        gap: "var(--ds-control-gap)",
        alignItems: "start",
        "& > *": { minWidth: 0 },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  );
}
