export const sapphireClinicalColors = {
  brand: {
    primary: {
      main: "#2563EB",
      hover: "#1D4ED8",
      light: "#60A5FA",
      soft: "#EFF6FF",
      contrastText: "#FFFFFF",
    },

    secondary: {
      main: "#06B6D4",
      hover: "#0891B2",
      soft: "#ECFEFF",
      contrastText: "#FFFFFF",
    },
  },

  /**
   * Industry accents are intentionally secondary to the ZGen platform blue.
   * Use them for profile selection, module badges, and contextual highlights;
   * keep the core navigation and actions on the platform palette.
   */
  industries: {
    pharmacy: { main: "#13B8E6", soft: "#E5F8FD", contrastText: "#073B4C" },
    foodManufacturing: { main: "#F59E0B", soft: "#FFF6DD", contrastText: "#5C3900" },
    generalManufacturing: { main: "#8B5CF6", soft: "#F0EAFF", contrastText: "#2E146B" },
    wholesale: { main: "#2563EB", soft: "#E8F0FF", contrastText: "#102A67" },
    retail: { main: "#D946EF", soft: "#FDEBFF", contrastText: "#5F155F" },
    restaurant: { main: "#F45D48", soft: "#FFF0EC", contrastText: "#6B2016" },
    general: { main: "#0EA5A4", soft: "#E4FAF8", contrastText: "#064B4A" },
  },

  light: {
    background: {
      default: "#F7F9FD",
      canvas: "#F7F9FD",
      paper: "#FFFFFF",
      subtle: "#F0F4FA",
      muted: "#E7EDF6",
    },

    text: {
      primary: "#0F172A",
      secondary: "#64748B",
      muted: "#94A3B8",
    },

    divider: "#E5EAF3",

    action: {
      hover: "#F0F5FF",
      selected: "#E7EDFF",
    },
  },

  dark: {
    background: {
      default: "#050C1C",
      canvas: "#050C1C",
      paper: "#0B1730",
      elevated: "#102142",
      subtle: "#071328",
      muted: "#0F1D3A",
    },

    text: {
      primary: "#F8FAFC",
      secondary: "#B3C0D8",
      muted: "#7F91B3",
    },

    divider: "rgba(96, 165, 250, 0.18)",

    action: {
      hover: "#102142",
      selected: "rgba(59, 130, 246, 0.22)",
    },
  },

  semantic: {
    success: {
      light: "#10B981",
      dark: "#34D399",
      soft: "#ECFDF5",
    },

    warning: {
      light: "#F59E0B",
      dark: "#FBBF24",
      soft: "#FFFBEB",
    },

    error: {
      light: "#F43F5E",
      dark: "#FB7185",
      soft: "#FFF1F2",
    },

    info: {
      light: "#0EA5E9",
      dark: "#38BDF8",
      soft: "#F0F9FF",
    },

    neutral: {
      light: "#64748B",
      dark: "#B3C0D8",
      soft: "#F1F5F9",
    },
  },

  gradients: {
    brand: "linear-gradient(135deg, #0EA5E9 0%, #2563EB 38%, #7C3AED 72%, #D946EF 100%)",
    heroPrimary: "linear-gradient(135deg, #0EA5E9 0%, #2563EB 38%, #7C3AED 72%, #D946EF 100%)",
    heroSecondary: "linear-gradient(135deg, #2563EB 0%, #06B6D4 45%, #8B5CF6 100%)",
    heroMint: "linear-gradient(135deg, rgba(239, 246, 255, 0.96) 0%, rgba(255, 255, 255, 0.96) 52%, rgba(236, 254, 255, 0.82) 100%)",
    lightAmbient: "radial-gradient(circle at 8% 0%, rgba(37, 99, 235, 0.16) 0%, transparent 34%), radial-gradient(circle at 92% 10%, rgba(6, 182, 212, 0.12) 0%, transparent 30%), radial-gradient(circle at 70% 88%, rgba(124, 58, 237, 0.08) 0%, transparent 28%)",
    darkAmbient: "radial-gradient(circle at 8% 0%, rgba(37, 99, 235, 0.28) 0%, transparent 34%), radial-gradient(circle at 92% 8%, rgba(6, 182, 212, 0.16) 0%, transparent 30%), radial-gradient(circle at 70% 88%, rgba(124, 58, 237, 0.16) 0%, transparent 28%)",
    panelGlow: "linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(247, 250, 255, 0.94) 56%, rgba(236, 254, 250, 0.72) 100%)",
    darkPanelGlow: "linear-gradient(135deg, rgba(11, 23, 48, 0.98) 0%, rgba(7, 19, 40, 0.94) 58%, rgba(13, 37, 64, 0.88) 100%)",
  },
} as const;

export type DesignColorScheme = keyof typeof sapphireClinicalColors;
