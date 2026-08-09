"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowForwardRounded, HomeRounded, SearchOff } from "@mui/icons-material";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import { useTranslations } from "next-intl";
import { BrandLogo, BrandSpectrum } from "@/shared/ui/brand-logo";
import { pharmacyGradients } from "@/shared/theme/mui-theme";
import { sapphireClinicalColors } from "@/theme/sapphire-clinical-colors";

function NotFoundBrand() {
  return (
    <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
      <BrandLogo variant="mark" width={74} height={54} alt="" priority />
      <Typography
        component="span"
        sx={{
          color: "#F8FAFC",
          fontFamily: '"Sora", "Segoe UI", sans-serif',
          fontSize: "2.25rem",
          fontWeight: 800,
          letterSpacing: "-0.065em",
          lineHeight: 1,
        }}
      >
        Zain<span style={{ color: "#00E0C6" }}>X</span>
      </Typography>
    </Stack>
  );
}

export default function NotFoundContent() {
  const router = useRouter();
  const states = useTranslations("states");
  const actions = useTranslations("actions");
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() =>
      headingRef.current?.focus({ preventScroll: true }),
    );
    const redirectTimer = window.setTimeout(() => router.replace("/"), 2200);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(redirectTimer);
    };
  }, [router]);

  return (
    <Box
      component="main"
      aria-labelledby="not-found-title"
      sx={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        position: "relative",
        overflow: "hidden",
        isolation: "isolate",
        px: { xs: 2, sm: 3 },
        py: { xs: 4, sm: 6 },
        color: sapphireClinicalColors.dark.text.primary,
        backgroundColor: sapphireClinicalColors.ink.deepest,
        backgroundImage: `${sapphireClinicalColors.gradients.darkAmbient}, linear-gradient(145deg, #071126 0%, #0A0F23 52%, #0D1B3D 100%)`,
        "&::before": {
          content: '""',
          position: "absolute",
          width: { xs: 320, md: 560 },
          height: { xs: 320, md: 560 },
          insetInlineEnd: { xs: "-34%", md: "-12%" },
          insetBlockStart: { xs: "-12%", md: "-24%" },
          borderRadius: "50%",
          background: pharmacyGradients.brandFlow,
          filter: "blur(90px)",
          opacity: 0.22,
          animation: "notFoundGlow 14s ease-in-out infinite",
          pointerEvents: "none",
          zIndex: -1,
        },
        "&::after": {
          content: '""',
          position: "absolute",
          inset: 0,
          backgroundImage: "radial-gradient(rgba(103,217,255,0.18) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage: "linear-gradient(135deg, transparent 0%, black 45%, transparent 100%)",
          opacity: 0.2,
          pointerEvents: "none",
          zIndex: -1,
        },
        "@keyframes notFoundGlow": {
          "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
          "50%": { transform: "translate3d(-8%, 12%, 0) scale(1.12)" },
        },
        "@media (prefers-reduced-motion: reduce)": {
          "&::before": { animation: "none" },
        },
      }}
    >
      <Stack sx={{ width: "100%", maxWidth: 620, alignItems: "center", gap: { xs: 2.5, sm: 3.5 } }}>
        <NotFoundBrand />
        <BrandSpectrum />

        <Paper
          variant="outlined"
          sx={{
            width: "100%",
            p: { xs: 3, sm: 5 },
            textAlign: "center",
            borderRadius: 4,
            borderColor: "rgba(103,217,255,0.24)",
            backgroundColor: "rgba(13,27,61,0.84)",
            backgroundImage: "linear-gradient(145deg, rgba(255,255,255,0.1), transparent 34%), linear-gradient(160deg, rgba(13,27,61,0.98), rgba(10,15,35,0.95))",
            boxShadow: "0 30px 90px rgba(0,0,0,0.32), 0 0 0 1px rgba(37,99,235,0.08)",
            backdropFilter: "blur(18px)",
          }}
        >
          <Stack spacing={2.5} sx={{ alignItems: "center" }}>
            <Box
              sx={{
                width: 76,
                height: 76,
                display: "grid",
                placeItems: "center",
                borderRadius: "24px",
                color: "#67D9FF",
                background: "linear-gradient(145deg, rgba(37,99,235,0.24), rgba(0,224,198,0.1))",
                border: "1px solid rgba(103,217,255,0.24)",
                boxShadow: "0 0 36px rgba(0,178,255,0.16)",
              }}
            >
              <SearchOff sx={{ fontSize: 38 }} aria-hidden="true" />
            </Box>

            <Stack spacing={1}>
              <Typography
                component="p"
                variant="overline"
                sx={{ color: "#67D9FF", fontWeight: 850, letterSpacing: "0.18em" }}
              >
                404 · ZAINX
              </Typography>
              <Typography
                id="not-found-title"
                ref={headingRef}
                component="h1"
                tabIndex={-1}
                variant="h4"
                sx={{ fontWeight: 800, letterSpacing: "-0.045em", color: "#F8FAFC", outline: "none" }}
              >
                {states("notFound")}
              </Typography>
              <Typography variant="body1" sx={{ color: "rgba(203,213,225,0.78)", lineHeight: 1.65 }}>
                {states("notFoundDescription")}
              </Typography>
            </Stack>

            <Stack spacing={1.5} sx={{ width: "100%", alignItems: "center" }}>
              <Button
                component={Link}
                href="/"
                variant="contained"
                size="large"
                startIcon={<HomeRounded />}
                endIcon={<ArrowForwardRounded />}
                sx={{
                  width: "100%",
                  maxWidth: 320,
                  minHeight: 50,
                  fontWeight: 800,
                  background: "var(--ds-color-brand-gradient)",
                  boxShadow: "0 12px 28px rgba(0,178,255,0.2)",
                  "&:hover": { background: "var(--ds-color-brand-gradient)", filter: "brightness(1.08)" },
                }}
              >
                {actions("goHome")}
              </Button>
              <Button
                type="button"
                variant="outlined"
                onClick={() => router.back()}
                sx={{ color: "rgba(248,250,252,0.82)", borderColor: "rgba(148,163,184,0.38)" }}
              >
                {actions("goBack")}
              </Button>
            </Stack>

            <Typography variant="caption" aria-live="polite" sx={{ color: "rgba(148,163,184,0.9)" }}>
              {states("notFoundRedirect")}
            </Typography>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
}
