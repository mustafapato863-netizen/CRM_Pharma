export const sapphireClinicalColors = {
  brand: {
    primary: {
      main: "#2563EB",
      hover: "#1D4ED8",
      light: "#00B2FF",
      soft: "#EFF6FF",
      contrastText: "#FFFFFF",
    },

    secondary: {
      main: "#00E0C6",
      hover: "#00BFAE",
      soft: "#E5FFFB",
      contrastText: "#0A0F23",
    },
  },

  ink: {
    deepest: "#0A0F23",
    navy: "#0D1B3D",
    slate: "#64748B",
    mist: "#E5E7EB",
  },

  /**
   * Industry accents stay contextual while the ZainX platform palette owns
   * navigation, actions, and system-level feedback.
   */
  industries: {
    pharmacy: { main: "#00B2FF", soft: "#E6F7FF", contrastText: "#003B59" },
    foodManufacturing: { main: "#F59E0B", soft: "#FFF6DD", contrastText: "#5C3900" },
    generalManufacturing: { main: "#0EA5E9", soft: "#E6F6FE", contrastText: "#063A58" },
    wholesale: { main: "#2563EB", soft: "#E8F0FF", contrastText: "#102A67" },
    retail: { main: "#14B8A6", soft: "#E4FBF7", contrastText: "#064E45" },
    restaurant: { main: "#F97316", soft: "#FFF1E8", contrastText: "#6B2700" },
    general: { main: "#00E0C6", soft: "#E5FFFB", contrastText: "#00483F" },
  },

  light: {
    background: {
      default: "#F5F8FC",
      canvas: "#F5F8FC",
      paper: "#FFFFFF",
      subtle: "#EEF3F8",
      muted: "#E5E7EB",
    },

    text: {
      primary: "#0A0F23",
      secondary: "#64748B",
      muted: "#94A3B8",
    },

    divider: "#DCE4EE",

    action: {
      hover: "#EEF6FF",
      selected: "#E4F0FF",
    },
  },

  dark: {
    background: {
      default: "#0A0F23",
      canvas: "#0A0F23",
      paper: "#0D1B3D",
      elevated: "#132856",
      subtle: "#0C1734",
      muted: "#132143",
    },

    text: {
      primary: "#F8FAFC",
      secondary: "#CBD5E1",
      muted: "#94A3B8",
    },

    divider: "rgba(148, 163, 184, 0.2)",

    action: {
      hover: "#132856",
      selected: "rgba(37, 99, 235, 0.24)",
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
      light: "#00B2FF",
      dark: "#38C9FF",
      soft: "#E6F7FF",
    },

    neutral: {
      light: "#64748B",
      dark: "#CBD5E1",
      soft: "#F1F5F9",
    },
  },

  gradients: {
    brand: "linear-gradient(135deg, #2563EB 0%, #00B2FF 52%, #00E0C6 100%)",
    heroPrimary: "linear-gradient(135deg, #0D1B3D 0%, #123C83 48%, #2563EB 100%)",
    heroSecondary: "linear-gradient(135deg, #2563EB 0%, #00B2FF 52%, #00E0C6 100%)",
    heroMint: "linear-gradient(135deg, rgba(238, 246, 255, 0.98) 0%, rgba(255, 255, 255, 0.98) 54%, rgba(229, 255, 251, 0.9) 100%)",
    lightAmbient: "radial-gradient(circle at 8% 0%, rgba(37, 99, 235, 0.12) 0%, transparent 34%), radial-gradient(circle at 92% 10%, rgba(0, 178, 255, 0.12) 0%, transparent 30%), radial-gradient(circle at 70% 88%, rgba(0, 224, 198, 0.08) 0%, transparent 28%)",
    darkAmbient: "radial-gradient(circle at 8% 0%, rgba(37, 99, 235, 0.24) 0%, transparent 34%), radial-gradient(circle at 92% 8%, rgba(0, 178, 255, 0.16) 0%, transparent 30%), radial-gradient(circle at 70% 88%, rgba(0, 224, 198, 0.12) 0%, transparent 28%)",
    panelGlow: "linear-gradient(135deg, rgba(255, 255, 255, 0.98) 0%, rgba(247, 250, 255, 0.96) 56%, rgba(229, 255, 251, 0.72) 100%)",
    darkPanelGlow: "linear-gradient(135deg, rgba(13, 27, 61, 0.98) 0%, rgba(10, 15, 35, 0.95) 58%, rgba(13, 45, 72, 0.9) 100%)",
  },
} as const;

export const zainxColors = sapphireClinicalColors;

export type DesignColorScheme = keyof typeof sapphireClinicalColors;
