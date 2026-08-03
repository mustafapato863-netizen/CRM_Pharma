import { sapphireClinicalColors } from "@/theme/sapphire-clinical-colors";
import { designGradients } from "@/shared/theme/tokens";

/**
 * Shared chart palette and layered tooltip tokens for operations workspaces.
 */
export const chartTheme = {
  colors: {
    primary: sapphireClinicalColors.brand.primary.main,
    primaryLight: sapphireClinicalColors.brand.primary.light,
    secondary: sapphireClinicalColors.brand.secondary.main,
    success: sapphireClinicalColors.semantic.success.light,
    warning: sapphireClinicalColors.semantic.warning.light,
    error: sapphireClinicalColors.semantic.error.light,
    info: sapphireClinicalColors.semantic.info.light,
  },

  series: [
    sapphireClinicalColors.brand.primary.main,
    sapphireClinicalColors.brand.secondary.main,
    sapphireClinicalColors.semantic.info.light,
    sapphireClinicalColors.semantic.warning.light,
    sapphireClinicalColors.semantic.success.light,
  ],

  gradients: {
    primaryFill: "linear-gradient(180deg, color-mix(in srgb, var(--mui-palette-primary-main) 24%, transparent) 0%, transparent 100%)",
    secondaryFill: "linear-gradient(180deg, color-mix(in srgb, var(--mui-palette-secondary-main) 24%, transparent) 0%, transparent 100%)",
    hero: designGradients.heroPrimary,
  },

  glassTooltipStyle: {
    borderRadius: "var(--ds-radius-md)",
    backdropFilter: "blur(18px) saturate(130%)",
    WebkitBackdropFilter: "blur(18px) saturate(130%)",
    backgroundColor: "color-mix(in srgb, var(--mui-palette-background-paper) 90%, var(--mui-palette-text-primary))",
    border: "1px solid color-mix(in srgb, var(--mui-palette-primary-main) 24%, var(--mui-palette-divider))",
    boxShadow: "var(--ds-elevation-overlay)",
    padding: "10px 14px",
    color: "var(--mui-palette-text-primary)",
    fontSize: "0.82rem",
    fontWeight: 600,
  },
} as const;
