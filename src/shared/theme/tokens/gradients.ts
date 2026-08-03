import { sapphireClinicalColors } from "./colors";

export const designGradients = {
  ...sapphireClinicalColors.gradients,
  ambientCssVariable: "var(--ds-gradient-ambient)",
  heroCssVariable: "var(--ds-gradient-hero)",
  panelCssVariable: "var(--ds-gradient-panel)",
} as const;
