import type { ReactNode } from "react";
import { Box, Button, Stack, Typography } from "@mui/material";
import { ArrowForwardRounded, AutoAwesomeRounded } from "@mui/icons-material";
import { componentTokens, designGradients } from "@/shared/theme/tokens";

type HeroInsightPanelProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
  direction?: "ltr" | "rtl";
};

export function HeroInsightPanel({
  eyebrow,
  title,
  description,
  actionLabel,
  onAction,
  children,
  direction = "ltr",
}: HeroInsightPanelProps) {
  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        minHeight: { xs: 204, md: 188 },
        borderRadius: { xs: 3, md: 3.25 },
        p: { xs: 2.25, md: 3 },
        color: "#FFFFFF",
        backgroundImage: designGradients.heroPrimary,
        boxShadow: "var(--ds-elevation-hero)",
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 18% 68%, rgba(255,255,255,0.14) 0 1px, transparent 2px), radial-gradient(circle at 24% 38%, rgba(255,255,255,0.12) 0 1px, transparent 2px), radial-gradient(circle at 68% 14%, rgba(255,255,255,0.16) 0 1px, transparent 2px), radial-gradient(ellipse at 72% 116%, transparent 0 46%, rgba(255,255,255,0.18) 47% 47.5%, transparent 48% 52%, rgba(255,255,255,0.1) 53% 53.5%, transparent 54%)",
          backgroundSize: "96px 72px, 132px 96px, 164px 112px, 100% 100%",
          opacity: 0.72,
          pointerEvents: "none",
        },
        "&::after": {
          content: '""',
          position: "absolute",
          insetInlineStart: "34%",
          insetBlockEnd: -136,
          width: 520,
          height: 250,
          borderRadius: "50%",
          border: "1px solid rgba(255,255,255,0.18)",
          boxShadow: "0 -10px 40px rgba(255,255,255,0.12)",
          transform: "rotate(-10deg)",
          pointerEvents: "none",
        },
      }}
    >
      <Stack
        spacing={1.5}
        sx={{
          position: "relative",
          zIndex: 1,
          minWidth: 0,
          maxWidth: { md: "58%" },
          pt: { md: 1 },
          overflowWrap: "anywhere",
        }}
      >
        {eyebrow ? (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
            <AutoAwesomeRounded sx={{ fontSize: 17, opacity: 0.88 }} />
            <Typography variant="caption" sx={{ fontWeight: 800, opacity: 0.86 }}>
              {eyebrow}
            </Typography>
          </Stack>
        ) : null}
        <Typography
          component="h1"
          variant="h3"
          sx={{ fontWeight: 850, letterSpacing: "-0.035em", fontSize: { xs: "1.7rem", md: "2rem" } }}
        >
          {title}
        </Typography>
        {description ? (
          <Typography variant="body1" sx={{ maxWidth: 660, opacity: 0.86 }}>
            {description}
          </Typography>
        ) : null}
        {actionLabel && onAction ? (
          <Button
            onClick={onAction}
            variant="outlined"
            endIcon={<ArrowForwardRounded sx={{ transform: direction === "rtl" ? "scaleX(-1)" : undefined }} />}
            sx={{
              alignSelf: "flex-start",
              color: "inherit",
              borderColor: "rgba(255,255,255,0.42)",
              backgroundColor: "rgba(255,255,255,0.1)",
              "&:hover": { borderColor: "#FFFFFF", backgroundColor: "rgba(255,255,255,0.18)" },
            }}
          >
            {actionLabel}
          </Button>
        ) : null}
      </Stack>
      {children ? (
        <Box
          sx={{
            position: { xs: "relative", md: "absolute" },
            insetInlineEnd: { md: 32 },
            insetBlockEnd: { md: 18 },
            zIndex: 1,
            mt: { xs: 1, md: 0 },
            alignSelf: { xs: "flex-start", md: "auto" },
          }}
        >
          {children}
        </Box>
      ) : null}
    </Box>
  );
}
