"use client";

import type { ReactNode } from "react";
import { Box, type BoxProps } from "@mui/material";

type AnimatedContainerProps = BoxProps & {
  children: ReactNode;
  delay?: number;
};

/**
 * Native CSS keyframe entrance animation container for smooth page/card entrance micro-interactions.
 * Zero extra bundle bloat, 60fps hardware accelerated GPU transitions.
 */
export function AnimatedContainer({
  children,
  delay = 0,
  sx,
  ...props
}: AnimatedContainerProps) {
  return (
    <Box
      sx={{
        animation: `fadeInUp 360ms cubic-bezier(0.25, 0.1, 0.25, 1) ${delay}ms both`,
        "@keyframes fadeInUp": {
          "0%": {
            opacity: 0,
            transform: "translate3d(0, 10px, 0)",
          },
          "100%": {
            opacity: 1,
            transform: "translate3d(0, 0, 0)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          animation: "none",
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  );
}

export function AnimatedItem({
  children,
  delay = 0,
  sx,
  ...props
}: AnimatedContainerProps) {
  return (
    <Box
      sx={{
        animation: `fadeInItem 280ms cubic-bezier(0.25, 0.1, 0.25, 1) ${delay}ms both`,
        "@keyframes fadeInItem": {
          "0%": {
            opacity: 0,
            transform: "translate3d(0, 6px, 0)",
          },
          "100%": {
            opacity: 1,
            transform: "translate3d(0, 0, 0)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          animation: "none",
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </Box>
  );
}
