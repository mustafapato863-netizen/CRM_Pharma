import type { ReactNode } from "react";
import { Paper, Stack, Typography } from "@mui/material";
import { componentTokens, designGradients } from "@/shared/theme/tokens";

type WorkspaceSurfaceProps = {
  children: ReactNode;
  title?: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
};

/**
 * Shared surface for operational pages. It keeps tables and forms visually
 * connected to the dashboard without clipping scrollable content.
 */
export function WorkspaceSurface({
  children,
  title,
  description,
  actions,
  className,
}: WorkspaceSurfaceProps) {
  return (
    <Paper
      component="section"
      variant="outlined"
      className={className}
      sx={{
        overflow: "visible",
        borderRadius: componentTokens.card.radius,
        borderColor:
          "color-mix(in srgb, var(--mui-palette-primary-main) 12%, var(--mui-palette-divider))",
        bgcolor:
          "color-mix(in srgb, var(--mui-palette-background-paper) 90%, transparent)",
        backgroundImage: designGradients.panelCssVariable,
        backdropFilter: "blur(14px) saturate(118%)",
        WebkitBackdropFilter: "blur(14px) saturate(118%)",
        boxShadow: "var(--ds-elevation-raised)",
      }}
    >
      {title || description || actions ? (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.25}
          sx={{
            alignItems: { xs: "stretch", sm: "center" },
            justifyContent: "space-between",
            px: { xs: 1.75, sm: 2.25 },
            py: 1.5,
            borderBottom: "1px solid",
            borderColor: "divider",
          }}
        >
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            {title ? (
              <Typography variant="subtitle1" sx={{ fontWeight: 850 }}>
                {title}
              </Typography>
            ) : null}
            {description ? (
              <Typography variant="body2" color="text.secondary">
                {description}
              </Typography>
            ) : null}
          </Stack>
          {actions ? <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>{actions}</Stack> : null}
        </Stack>
      ) : null}
      {children}
    </Paper>
  );
}
