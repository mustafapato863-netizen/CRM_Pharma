export const surfaceRecipes = {
  canvas: {
    backgroundColor: "var(--ds-color-canvas)",
    backgroundImage: "var(--ds-gradient-ambient)",
    backgroundAttachment: "fixed",
  },
  solid: {
    backgroundColor: "var(--ds-color-surface)",
    border: "1px solid var(--ds-color-border-subtle)",
  },
  layered: {
    backgroundColor: "var(--ds-color-surface)",
    backgroundImage: "none",
    border: "1px solid var(--ds-color-border-subtle)",
  },
  hero: {
    backgroundImage: "var(--ds-gradient-hero)",
    color: "#FFFFFF",
    border: "1px solid color-mix(in srgb, var(--ds-color-brand) 42%, transparent)",
    boxShadow: "var(--ds-elevation-hero)",
  },
} as const;
