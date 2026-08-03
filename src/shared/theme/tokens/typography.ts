export const typographyTokens = {
  latin: '"IBM Plex Sans", "Segoe UI", sans-serif',
  arabic: '"IBM Plex Sans Arabic", "Noto Sans Arabic", "Segoe UI", sans-serif',
  scale: {
    display: { size: "clamp(2.25rem, 4vw, 4rem)", lineHeight: 1.05, weight: 800 },
    pageTitle: { size: "clamp(1.75rem, 2.6vw, 2.5rem)", lineHeight: 1.12, weight: 800 },
    sectionTitle: { size: "1.125rem", lineHeight: 1.35, weight: 750 },
    body: { size: "0.9375rem", lineHeight: 1.55, weight: 400 },
    label: { size: "0.8125rem", lineHeight: 1.35, weight: 700 },
    caption: { size: "0.75rem", lineHeight: 1.45, weight: 500 },
  },
} as const;
