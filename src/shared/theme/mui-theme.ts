import { alpha, createTheme } from "@mui/material/styles";
import type {} from "@mui/x-data-grid/themeAugmentation";

import { sapphireClinicalColors } from "@/theme/sapphire-clinical-colors";
import {
  componentTokens,
  elevationTokens,
  motionTokens,
  radiiTokens,
  typographyTokens,
} from "@/shared/theme/tokens";

declare module "@mui/material/Card" {
  interface CardPropsVariantOverrides {
    glass: true;
  }
}

const colors = sapphireClinicalColors;

/*
 * Compatibility export.
 * Existing Login / Dashboard screens may import this while visual cleanup
 * is still in progress. Keep raw gradient strings centralized in the
 * official color source only.
 */
export const pharmacyGradients = {
  brandFlow: colors.gradients.brand,
  ambientLight: colors.gradients.lightAmbient,
  ambientDark: colors.gradients.darkAmbient,
} as const;

export function createPharmacyTheme(direction: "ltr" | "rtl" = "ltr") {
  const isRtl = direction === "rtl";

  return createTheme({
    cssVariables: {
      colorSchemeSelector: "data-mui-color-scheme",
    },

    colorSchemes: {
      light: {
        palette: {
          primary: {
            main: colors.brand.primary.main,
            light: colors.brand.primary.light,
            dark: colors.brand.primary.hover,
            contrastText: colors.brand.primary.contrastText,
          },

          secondary: {
            main: colors.brand.secondary.main,
            light: colors.brand.secondary.soft,
            dark: colors.brand.secondary.hover,
            contrastText: colors.brand.secondary.contrastText,
          },

          success: {
            main: colors.semantic.success.light,
            light: colors.semantic.success.soft,
            dark: colors.semantic.success.light,
            contrastText: colors.brand.primary.contrastText,
          },

          warning: {
            main: colors.semantic.warning.light,
            light: colors.semantic.warning.soft,
            dark: colors.semantic.warning.light,
            contrastText: colors.brand.primary.contrastText,
          },

          error: {
            main: colors.semantic.error.light,
            light: colors.semantic.error.soft,
            dark: colors.semantic.error.light,
            contrastText: colors.brand.primary.contrastText,
          },

          info: {
            main: colors.semantic.info.light,
            light: colors.semantic.info.soft,
            dark: colors.semantic.info.light,
            contrastText: colors.brand.primary.contrastText,
          },

          background: {
            default: colors.light.background.default,
            paper: colors.light.background.paper,
          },

          text: {
            primary: colors.light.text.primary,
            secondary: colors.light.text.secondary,
          },

          divider: colors.light.divider,

          action: {
            hover: colors.light.action.hover,
            selected: colors.light.action.selected,
          },
        },
      },

      dark: {
        palette: {
          primary: {
            main: colors.brand.primary.light,
            light: colors.brand.primary.light,
            dark: colors.brand.primary.main,
            contrastText: colors.brand.primary.contrastText,
          },

          secondary: {
            main: colors.brand.secondary.main,
            light: colors.brand.secondary.soft,
            dark: colors.brand.secondary.hover,
            contrastText: colors.brand.secondary.contrastText,
          },

          success: {
            main: colors.semantic.success.dark,
            light: colors.semantic.success.dark,
            dark: colors.semantic.success.light,
            contrastText: colors.dark.background.default,
          },

          warning: {
            main: colors.semantic.warning.dark,
            light: colors.semantic.warning.dark,
            dark: colors.semantic.warning.light,
            contrastText: colors.dark.background.default,
          },

          error: {
            main: colors.semantic.error.dark,
            light: colors.semantic.error.dark,
            dark: colors.semantic.error.light,
            contrastText: colors.dark.background.default,
          },

          info: {
            main: colors.semantic.info.dark,
            light: colors.semantic.info.dark,
            dark: colors.semantic.info.light,
            contrastText: colors.dark.background.default,
          },

          background: {
            default: colors.dark.background.default,
            paper: colors.dark.background.paper,
          },

          text: {
            primary: colors.dark.text.primary,
            secondary: colors.dark.text.secondary,
          },

          divider: colors.dark.divider,

          action: {
            hover: colors.dark.action.hover,
            selected: colors.dark.action.selected,
          },
        },
      },
    },

    direction,

    shape: {
      borderRadius: radiiTokens.md,
    },

    spacing: 8,

    typography: {
      fontFamily: isRtl ? typographyTokens.arabic : typographyTokens.latin,

      h1: {
        fontSize: "1.75rem",
        fontWeight: 700,
        lineHeight: 1.285,
      },

      h2: {
        fontSize: "1.375rem",
        fontWeight: 600,
        lineHeight: 1.363,
      },

      h3: {
        fontSize: "1.125rem",
        fontWeight: 600,
        lineHeight: 1.444,
      },

      h4: {
        fontSize: "1.75rem",
        fontWeight: 700,
        lineHeight: 1.285,
      },

      h5: {
        fontSize: "1.375rem",
        fontWeight: 600,
        lineHeight: 1.363,
      },

      h6: {
        fontSize: "1.125rem",
        fontWeight: 600,
        lineHeight: 1.444,
      },

      subtitle1: {
        fontSize: "0.95rem",
        fontWeight: 700,
      },

      subtitle2: {
        fontSize: "0.875rem",
        fontWeight: 700,
      },

      body1: {
        fontSize: "1rem",
        lineHeight: 1.5,
      },

      body2: {
        fontSize: "0.875rem",
        lineHeight: 1.5,
      },

      caption: {
        fontSize: "0.75rem",
        lineHeight: 1.4,
      },

      button: {
        textTransform: "none",
        fontWeight: 600,
        fontSize: "0.875rem",
      },
    },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            minHeight: "100%",
            backgroundColor: "var(--mui-palette-background-default)",
            backgroundImage: "var(--ds-gradient-ambient)",
          },

          body: {
            minHeight: "100%",
            backgroundColor: "var(--mui-palette-background-default)",
            backgroundImage: "var(--ds-gradient-ambient)",
            backgroundAttachment: "fixed",
            color: "var(--mui-palette-text-primary)",
            transition: "background-color 180ms ease, color 180ms ease",
          },

          "#__next": {
            minHeight: "100%",
          },

          "::selection": {
            backgroundColor: alpha(colors.brand.primary.main, 0.22),
          },

          "*:focus-visible": {
            outline: "2px solid var(--mui-palette-primary-main)",
            outlineOffset: 2,
          },
        },
      },

      MuiAppBar: {
        defaultProps: {
          color: "inherit",
          elevation: 0,
        },

        styleOverrides: {
          root: {
            backgroundImage: "none",
            borderRadius: 0,
          },
        },
      },

      MuiToolbar: {
        styleOverrides: {
          root: {
            minHeight: 56,

            "@media (min-width:1200px)": {
              minHeight: 64,
            },
          },
        },
      },

      /*
       * Never apply a global Paper radius.
       * Paper is also used internally by Drawers, Menus, Popovers and Dialogs.
       */
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
        variants: [
          {
            props: {
              variant: "outlined",
            },
            style: {
              borderRadius: radiiTokens.lg,
              borderColor:
                "color-mix(in srgb, var(--mui-palette-primary-main) 12%, var(--mui-palette-divider))",
              backgroundColor:
                "color-mix(in srgb, var(--mui-palette-background-paper) 90%, transparent)",
              backgroundImage: "var(--ds-gradient-panel)",
              backdropFilter: "blur(12px) saturate(116%)",
              WebkitBackdropFilter: "blur(12px) saturate(116%)",
              boxShadow: "var(--ds-elevation-raised)",
            },
          },
        ],
      },

      MuiCard: {
        defaultProps: {
          variant: "outlined",
        },

        styleOverrides: {
          root: {
            borderRadius: radiiTokens.lg,
            backgroundImage: "none",
            transition: motionTokens.interactive,
          },
        },

        variants: [
          {
            props: {
              variant: "outlined",
            },

            style: {
              borderColor:
                "color-mix(in srgb, var(--mui-palette-primary-main) 14%, var(--mui-palette-divider))",
              backgroundColor:
                "color-mix(in srgb, var(--mui-palette-background-paper) 88%, transparent)",
              backgroundImage: "var(--ds-gradient-panel)",
              backdropFilter: "blur(12px) saturate(120%)",
              WebkitBackdropFilter: "blur(12px) saturate(120%)",
              boxShadow: "var(--ds-elevation-raised)",
            },
          },

          {
            props: {
              variant: "elevation",
            },

            style: {
              border: "none",
              boxShadow: elevationTokens.raised,
            },
          },

          /*
           * Brand glass surface for summary cards and page panels.
           * Data tables still use solid outlined cards for readability.
           */
          {
            props: {
              variant: "glass",
            },

            style: {
              position: "relative",
              overflow: "hidden",
              borderRadius: radiiTokens.xl,
              border: `1px solid ${alpha(colors.light.divider, 0.9)}`,
              backgroundColor: alpha(colors.light.background.paper, 0.82),
              backgroundImage: "var(--ds-gradient-panel)",
              backdropFilter: "blur(18px) saturate(130%)",
              WebkitBackdropFilter: "blur(18px) saturate(130%)",
              boxShadow: "var(--ds-elevation-raised)",

              "[data-mui-color-scheme='dark'] &": {
                borderColor: alpha(colors.brand.primary.light, 0.2),
                backgroundColor: alpha(colors.dark.background.paper, 0.82),
                backgroundImage: "var(--ds-gradient-panel)",
                boxShadow: "var(--ds-elevation-overlay)",
              },

              "&::before": {
                content: '""',
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                background: "linear-gradient(115deg, rgba(255, 255, 255, 0.34) 0%, transparent 40%)",
                opacity: 0.7,
              },
            },
          },
        ],
      },

      MuiCardContent: {
        styleOverrides: {
          root: {
            padding: componentTokens.card.padding,

            "&:last-child": {
              paddingBottom: componentTokens.card.padding,
            },
          },
        },
      },

      MuiCardHeader: {
        styleOverrides: {
          root: {
            padding: componentTokens.card.padding,
            paddingBottom: 0,
          },
        },
      },

      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },

        styleOverrides: {
          root: {
            minHeight: componentTokens.button.minTouchTarget,
            borderRadius: componentTokens.button.radius,
          },
        },
      },

      MuiIconButton: {
        styleOverrides: {
          root: {
            minWidth: componentTokens.button.minTouchTarget,
            minHeight: componentTokens.button.minTouchTarget,
            borderRadius: radiiTokens.pill,
          },
        },
      },

      MuiTextField: {
        defaultProps: {
          size: "small",
          fullWidth: true,
          variant: "outlined",
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            minHeight: componentTokens.input.height,
            borderRadius: componentTokens.input.radius,
            backgroundColor: "var(--mui-palette-background-paper)",

            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: "var(--mui-palette-divider)",
            },

            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: "var(--mui-palette-text-secondary)",
            },

            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: "var(--mui-palette-primary-main)",
              borderWidth: 1,
            },
          },
        },
      },

      MuiAutocomplete: {
        defaultProps: {
          size: "small",
        },
      },

      MuiChip: {
        defaultProps: {
          size: "small",
        },

        styleOverrides: {
          root: {
            fontWeight: 600,
            borderRadius: radiiTokens.sm,
          },

          outlined: {
            backgroundColor: "var(--mui-palette-background-paper)",
            border: "1px solid var(--mui-palette-divider)",

            "&.MuiChip-colorPrimary": {
              backgroundColor: alpha(colors.brand.primary.main, 0.08),
              color: "var(--mui-palette-primary-main)",
              borderColor: alpha(colors.brand.primary.main, 0.24),
            },

            "&.MuiChip-colorSecondary": {
              backgroundColor: alpha(colors.brand.secondary.main, 0.08),
              color: "var(--mui-palette-secondary-main)",
              borderColor: alpha(colors.brand.secondary.main, 0.24),
            },

            "&.MuiChip-colorSuccess": {
              backgroundColor: alpha(colors.semantic.success.light, 0.1),
              color: "var(--mui-palette-success-main)",
              borderColor: alpha(colors.semantic.success.light, 0.24),

              "[data-mui-color-scheme='dark'] &": {
                backgroundColor: alpha(colors.semantic.success.dark, 0.12),
                borderColor: alpha(colors.semantic.success.dark, 0.26),
              },
            },

            "&.MuiChip-colorWarning": {
              backgroundColor: alpha(colors.semantic.warning.light, 0.1),
              color: "var(--mui-palette-warning-main)",
              borderColor: alpha(colors.semantic.warning.light, 0.24),

              "[data-mui-color-scheme='dark'] &": {
                backgroundColor: alpha(colors.semantic.warning.dark, 0.12),
                borderColor: alpha(colors.semantic.warning.dark, 0.26),
              },
            },

            "&.MuiChip-colorError": {
              backgroundColor: alpha(colors.semantic.error.light, 0.1),
              color: "var(--mui-palette-error-main)",
              borderColor: alpha(colors.semantic.error.light, 0.24),

              "[data-mui-color-scheme='dark'] &": {
                backgroundColor: alpha(colors.semantic.error.dark, 0.12),
                borderColor: alpha(colors.semantic.error.dark, 0.26),
              },
            },

            "&.MuiChip-colorInfo": {
              backgroundColor: alpha(colors.semantic.info.light, 0.1),
              color: "var(--mui-palette-info-main)",
              borderColor: alpha(colors.semantic.info.light, 0.24),

              "[data-mui-color-scheme='dark'] &": {
                backgroundColor: alpha(colors.semantic.info.dark, 0.12),
                borderColor: alpha(colors.semantic.info.dark, 0.26),
              },
            },
          },
        },
      },

      MuiListItemButton: {
        styleOverrides: {
          root: {
            minHeight: 40,
            borderRadius: componentTokens.navigation.radius,
            marginBlock: 2,
            color: "var(--mui-palette-text-secondary)",

            "& .MuiListItemIcon-root": {
              color: "var(--mui-palette-text-secondary)",
            },

            "&:hover": {
              backgroundColor: "var(--mui-palette-action-hover)",
              color: "var(--mui-palette-text-primary)",

              "& .MuiListItemIcon-root": {
                color: "var(--mui-palette-text-primary)",
              },
            },

            "&.Mui-selected": {
              backgroundColor: "var(--mui-palette-action-selected)",
              color: "var(--mui-palette-primary-main)",
              fontWeight: 700,

              "& .MuiListItemIcon-root": {
                color: "var(--mui-palette-primary-main)",
              },

              "&:hover": {
                backgroundColor: "var(--mui-palette-action-selected)",
              },
            },
          },
        },
      },

      MuiDrawer: {
        styleOverrides: {
          paper: {
            borderRadius: 0,
            backgroundImage: "none",
          },
        },
      },

      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: radiiTokens.md,
            backgroundImage: "none",
            border: "1px solid var(--mui-palette-divider)",
          },
        },
      },

      MuiMenuItem: {
        styleOverrides: {
          root: {
            minHeight: 36,
          },
        },
      },

      MuiDialog: {
        defaultProps: {
          fullWidth: true,
          maxWidth: "sm",
        },

        styleOverrides: {
          paper: {
            borderRadius: radiiTokens.lg,
            backgroundImage: "none",
          },
        },
      },

      MuiDialogTitle: {
        styleOverrides: {
          root: {
            padding: "20px 24px 0",
          },
        },
      },

      MuiDialogContent: {
        styleOverrides: {
          root: {
            padding: "16px 24px",
          },
        },
      },

      MuiDialogActions: {
        styleOverrides: {
          root: {
            padding: "0 24px 20px",
          },
        },
      },

      MuiTooltip: {
        defaultProps: {
          arrow: true,
        },
        styleOverrides: {
          tooltip: {
            borderRadius: radiiTokens.md,
            padding: "8px 14px",
            fontSize: "0.78rem",
            fontWeight: 600,
            letterSpacing: "0.015em",
            backdropFilter: "blur(16px) saturate(140%)",
            WebkitBackdropFilter: "blur(16px) saturate(140%)",
            backgroundColor: "rgba(17, 26, 45, 0.92)",
            color: "#F6F8FC",
            boxShadow: "0 12px 32px rgba(10, 16, 32, 0.35)",
            border: "1px solid rgba(91, 109, 255, 0.22)",
            "[data-mui-color-scheme='light'] &": {
              backgroundColor: "rgba(24, 34, 48, 0.94)",
              color: "#FFFFFF",
              borderColor: "rgba(57, 87, 255, 0.28)",
            },
          },
          arrow: {
            color: "rgba(17, 26, 45, 0.92)",
            "[data-mui-color-scheme='light'] &": {
              color: "rgba(24, 34, 48, 0.94)",
            },
          },
        },
      },

      MuiSkeleton: {
        defaultProps: {
          animation: "wave",
        },
      },

      MuiAlert: {
        defaultProps: {
          variant: "outlined",
        },

        styleOverrides: {
          root: {
            alignItems: "center",
            borderRadius: radiiTokens.md,
          },
        },
      },

      /*
       * Standard MUI Table baseline.
       * Operational pages remain solid, readable and low-decoration with micro-animations.
       */
      MuiTableCell: {
        styleOverrides: {
          root: {
            borderBottomColor: "var(--mui-palette-divider)",
            padding: "8px 12px",
            fontSize: "0.82rem",
            verticalAlign: "middle",
          },

          head: {
            color: "var(--mui-palette-text-secondary)",
            fontWeight: 700,
            fontSize: "0.75rem",
            letterSpacing: "0.04em",
            backgroundColor: "var(--mui-palette-action-hover)",
            whiteSpace: "nowrap",
          },
        },
      },

      MuiTableContainer: {
        styleOverrides: {
          root: {
            backgroundColor: "var(--mui-palette-background-paper)",
          },
        },
      },

      MuiTableHead: {
        styleOverrides: {
          root: {
            backgroundColor: "var(--mui-palette-action-hover)",
          },
        },
      },

      MuiTableBody: {
        styleOverrides: {
          root: {
            "& .MuiTableRow-root:hover": {
              backgroundColor: "var(--mui-palette-action-hover)",
            },
          },
        },
      },

      MuiTableRow: {
        styleOverrides: {
          root: {
            transition:
              "background-color 180ms cubic-bezier(0.4, 0, 0.2, 1), transform 180ms cubic-bezier(0.4, 0, 0.2, 1), box-shadow 180ms ease",
            "&:hover": {
              backgroundColor: "var(--mui-palette-action-hover)",
              transform: "translateY(-1px)",
            },

            "&.Mui-selected": {
              backgroundColor: "var(--mui-palette-action-selected)",

              "&:hover": {
                backgroundColor: "var(--mui-palette-action-selected)",
                transform: "translateY(-1px)",
              },
            },

            "&:last-child .MuiTableCell-root": {
              borderBottom: 0,
            },
          },
        },
      },

      MuiTablePagination: {
        styleOverrides: {
          root: {
            borderTop: "1px solid var(--mui-palette-divider)",
            color: "var(--mui-palette-text-secondary)",
          },

          toolbar: {
            minHeight: 48,
          },
        },
      },

      MuiBreadcrumbs: {
        styleOverrides: {
          root: {
            fontSize: "0.875rem",
          },
        },
      },

      /*
       * MUI X DataGrid is a first-class CRM workspace surface.
       * No fake div tables, custom pagination or custom selection system.
       */
      MuiDataGrid: {
        defaultProps: {
          density: "standard",
          disableRowSelectionOnClick: true,
          rowHeight: 44,
          columnHeaderHeight: 42,
        },

        styleOverrides: {
          root: {
            border: 0,
            borderRadius: radiiTokens.md,
            backgroundColor: "var(--mui-palette-background-paper)",
            color: "var(--mui-palette-text-primary)",

            "& .MuiDataGrid-columnHeaders": {
              backgroundColor: "var(--mui-palette-action-hover)",
              borderBottomColor: "var(--mui-palette-divider)",
            },

            "& .MuiDataGrid-columnHeader": {
              backgroundColor: "var(--mui-palette-action-hover)",
            },

            "& .MuiDataGrid-columnHeaderTitle": {
              color: "var(--mui-palette-text-secondary)",
              fontWeight: 700,
              fontSize: "0.75rem",
              letterSpacing: "0.04em",
            },

            "& .MuiDataGrid-columnSeparator": {
              color: "var(--mui-palette-divider)",
            },

            "& .MuiDataGrid-cell": {
              borderBottomColor: "var(--mui-palette-divider)",
            },

            "& .MuiDataGrid-cell:focus, & .MuiDataGrid-columnHeader:focus": {
              outline: "none",
            },

            "& .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus-within":
              {
                outline: "2px solid var(--mui-palette-primary-main)",
                outlineOffset: -2,
              },

            "& .MuiDataGrid-row:hover": {
              backgroundColor: "var(--mui-palette-action-hover)",
            },

            "& .MuiDataGrid-row.Mui-selected": {
              backgroundColor: "var(--mui-palette-action-selected)",

              "&:hover": {
                backgroundColor: "var(--mui-palette-action-selected)",
              },
            },

            "& .MuiDataGrid-footerContainer": {
              borderTopColor: "var(--mui-palette-divider)",
            },

            "& .MuiDataGrid-toolbarContainer": {
              padding: 12,
              borderBottom: "1px solid var(--mui-palette-divider)",
            },
          },
        },
      },
    },
  });
}

declare module "@mui/material" {
  interface PaperPropsVariantOverrides {
    glass: true;
  }
}
