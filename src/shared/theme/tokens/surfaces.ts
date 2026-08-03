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
    backgroundColor: "color-mix(in srgb, var(--ds-color-surface) 86%, transparent)",
    backgroundImage: "var(--ds-gradient-panel)",
    border: "1px solid color-mix(in srgb, var(--ds-color-border-subtle) 86%, transparent)",
    backdropFilter: "blur(16px) saturate(125%)",
    WebkitBackdropFilter: "blur(16px) saturate(125%)",
  },
  hero: {
    backgroundImage: "var(--ds-gradient-hero)",
    color: "#FFFFFF",
    border: "1px solid color-mix(in srgb, var(--ds-color-brand) 42%, transparent)",
    boxShadow: "var(--ds-elevation-hero)",
  },
} as const;
