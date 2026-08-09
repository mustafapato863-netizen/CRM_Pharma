"use client";

import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import {
  Alert,
  Box,
  Button,
  Card,
  Collapse,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { loginAction } from "@/actions/login";
import { useLocale } from "@/shared/hooks/use-locale";
import { pharmacyGradients } from "@/shared/theme/mui-theme";
import { sapphireClinicalColors } from "@/theme/sapphire-clinical-colors";
import { app } from "@/shared/constants/app";
import { BrandLogo, BrandSpectrum } from "@/shared/ui/brand-logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { showError, showSuccess } from "@/shared/lib/toast";

const loginSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginBrandLockup({ mobile = false }: { mobile?: boolean }) {
  return (
    <Stack direction="row" spacing={{ xs: 1, md: 1.5 }} sx={{ alignItems: "center" }}>
      <BrandLogo
        variant="mark"
        width={mobile ? 64 : 94}
        height={mobile ? 48 : 70}
        alt=""
        priority
      />
      <Typography
        component="span"
        sx={{
          color: "#F8FAFC",
          fontFamily: '"Sora", "Segoe UI", sans-serif',
          fontSize: mobile ? "1.75rem" : "2.6rem",
          fontWeight: 750,
          letterSpacing: "-0.065em",
          lineHeight: 1,
        }}
      >
        Zain<span style={{ color: "#00E0C6" }}>X</span>
      </Typography>
    </Stack>
  );
}

export default function LoginForm() {
  const router = useRouter();
  const { messages } = useLocale();
  const [serverError, setServerError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isEntering, setIsEntering] = useState(true);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [lastUsername, setLastUsername] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
      rememberMe: true,
    },
  });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setIsEntering(false));
    const saved = window.localStorage.getItem("pharmacy-crm:last-username");
    if (saved) {
      setLastUsername(saved);
      setValue("username", saved);
    }

    return () => window.cancelAnimationFrame(frame);
  }, [setValue]);

  const onSubmit = handleSubmit((values) => {
    const formData = new FormData();
    formData.set("username", values.username.trim());
    formData.set("password", values.password);
    formData.set("rememberMe", String(Boolean(values.rememberMe)));

    setServerError(null);

    startTransition(async () => {
      const result = await loginAction({}, formData);

      if (result.error) {
        setServerError(result.error);
        showError(result.error);
        return;
      }

      const signInResult = await signIn("credentials", {
        username: values.username.trim(),
        password: values.password,
        callbackUrl: "/dashboard",
        redirect: false,
      });

      if (signInResult?.error) {
        const message = messages.login.invalidCredentials;
        setServerError(message);
        showError(message);
        return;
      }

      if (values.rememberMe) {
        window.localStorage.setItem("pharmacy-crm:last-username", values.username.trim());
      } else {
        window.localStorage.removeItem("pharmacy-crm:last-username");
      }

      showSuccess(messages.login.welcomeBack);
      setIsSuccess(true);
      await new Promise((resolve) => window.setTimeout(resolve, 680));
      router.replace(signInResult?.url ?? "/dashboard");
      router.refresh();
    });
  });

  return (
    <Box
      component="main"
      data-login-state={isSuccess ? "success" : isEntering ? "entering" : "ready"}
      aria-busy={isPending}
      sx={{
        minHeight: "100svh",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        backgroundColor: "#071126",
        backgroundImage:
          "radial-gradient(circle at 74% 18%, rgba(0,178,255,0.16), transparent 30%), radial-gradient(circle at 78% 88%, rgba(0,224,198,0.12), transparent 34%), linear-gradient(135deg, #071126 0%, #0A0F23 48%, #0D1B3D 100%)",
        backgroundSize: "140% 140%, 140% 140%, 180% 180%",
        animation: "loginGradientShift 18s ease-in-out infinite",
        "@keyframes loginGradientShift": {
          "0%, 100%": { backgroundPosition: "0% 50%, 100% 70%, 0% 50%" },
          "50%": { backgroundPosition: "100% 34%, 0% 54%, 100% 50%" },
        },
        "&[data-login-state='success'] .login-form-surface": {
          opacity: 0.35,
          transform: "translateY(14px) scale(0.985)",
        },
        "&[data-login-state='success'] .login-brand-lockup": {
          animation: "loginLogoExit 620ms cubic-bezier(0.2, 0.75, 0.25, 1) forwards",
        },
        "@keyframes loginLogoExit": {
          "0%": { transform: "translateY(0) scale(1)", filter: "brightness(1)" },
          "45%": { transform: "translateY(-8px) scale(1.045)", filter: "brightness(1.2)" },
          "100%": { transform: "translateY(-28px) scale(0.78)", filter: "brightness(1.35)", opacity: 0 },
        },
        "@media (prefers-reduced-motion: reduce)": {
          animation: "none",
          "&[data-login-state='success'] .login-form-surface": {
            opacity: 0.6,
            transform: "none",
          },
          "&[data-login-state='success'] .login-brand-lockup": {
            animation: "none",
            opacity: 0.35,
          },
        },
      }}
    >
      {/* --------------------------------------------------------------- */}
      {/* Brand panel — the dark, gradient-lit cover treatment from the   */}
      {/* design system's title page, with the brand-flow gradient as an */}
      {/* ambient aurora instead of a flat fill.                          */}
      {/* --------------------------------------------------------------- */}
      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          flex: "0 0 44%",
          minHeight: "100svh",
          position: "relative",
          overflow: "hidden",
          flexDirection: "column",
          justifyContent: "space-between",
          p: { md: 6, lg: 8 },
          color: sapphireClinicalColors.dark.text.primary,
          background: `linear-gradient(165deg, ${sapphireClinicalColors.ink.deepest} 0%, ${sapphireClinicalColors.dark.background.paper} 55%, ${sapphireClinicalColors.dark.background.elevated} 100%)`,
          backgroundSize: "180% 180%",
          animation: "loginPanelShift 22s ease-in-out infinite",
          "@keyframes loginPanelShift": {
            "0%, 100%": { backgroundPosition: "0% 50%" },
            "50%": { backgroundPosition: "100% 42%" },
          },
          "@media (prefers-reduced-motion: reduce)": { animation: "none" },
        }}
      >
        {/* aurora — a soft, slowly drifting wash of the brand gradient */}
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            top: "-20%",
            right: "-30%",
            width: 560,
            height: 560,
            borderRadius: "50%",
            background: pharmacyGradients.brandFlow,
            filter: "blur(120px)",
            opacity: 0.4,
            animation: "auroraDrift 16s ease-in-out infinite",
            "@keyframes auroraDrift": {
              "0%, 100%": { transform: "translate(0, 0) scale(1)" },
              "50%": { transform: "translate(-6%, 8%) scale(1.08)" },
            },
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        />
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            backgroundImage: `radial-gradient(${alpha(sapphireClinicalColors.dark.text.primary, 0.08)} 1px, transparent 1px)`,
            backgroundSize: "22px 22px",
            maskImage: `linear-gradient(180deg, transparent, ${alpha(sapphireClinicalColors.dark.background.default, 0.6)} 40%, transparent 85%)`,
          }}
        />

        <Stack spacing={1.25} sx={{ position: "relative", zIndex: 1 }}>
          <Box
            className="login-brand-lockup"
            sx={{
              width: "fit-content",
              transformOrigin: "center left",
              animation: "loginLogoReveal 760ms cubic-bezier(0.2, 0.75, 0.25, 1) both",
              "@keyframes loginLogoReveal": {
                "0%": { opacity: 0, transform: "translateY(18px) scale(0.88)", filter: "blur(8px)" },
                "65%": { opacity: 1, transform: "translateY(-3px) scale(1.02)", filter: "blur(0)" },
                "100%": { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0)" },
              },
              "@media (prefers-reduced-motion: reduce)": { animation: "none" },
            }}
          >
            <LoginBrandLockup />
          </Box>
          <BrandSpectrum />

          <Typography
            variant="h5"
            sx={{
              fontWeight: 500,
              fontStyle: "italic",
              lineHeight: 1.4,
              maxWidth: 360,
              color: alpha(sapphireClinicalColors.dark.text.primary, 0.82),
              textWrap: "pretty",
            }}
          >
            {messages.login.brandSubtitle}
          </Typography>
        </Stack>

        <Stack
          spacing={1.25}
          sx={{
            position: "relative",
            zIndex: 1,
            maxWidth: 390,
            alignSelf: "flex-start",
            py: 3,
          }}
        >
          <Typography
            variant="overline"
            sx={{ color: "#67D9FF", fontWeight: 850, letterSpacing: "0.16em" }}
          >
            {messages.login.brandTitle}
          </Typography>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 750,
              letterSpacing: "-0.045em",
              lineHeight: 1.12,
              color: "#F8FAFC",
              textWrap: "balance",
            }}
          >
            {messages.login.brandFocus}
          </Typography>
          <Box
            aria-hidden="true"
            sx={{
              width: 112,
              height: 4,
              borderRadius: 999,
              background: "var(--ds-color-brand-gradient)",
              boxShadow: "0 0 28px rgba(0,178,255,0.42)",
            }}
          />
        </Stack>

        <Typography
          variant="body2"
          sx={{
            position: "relative",
            zIndex: 1,
            color: alpha(sapphireClinicalColors.dark.text.primary, 0.62),
            borderTop: `1px solid ${alpha(sapphireClinicalColors.dark.text.primary, 0.14)}`,
            pt: 2.5,
            maxWidth: 380,
          }}
        >
          {messages.login.brandDescription}
        </Typography>
      </Box>

      {/* --------------------------------------------------------------- */}
      {/* Form panel — sits over the theme's ambient body wash, with the  */}
      {/* form itself presented as a Glass Card, the system's signature   */}
      {/* elevated surface.                                                */}
      {/* --------------------------------------------------------------- */}
      <Box
        className="login-form-column"
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          position: "relative",
          overflow: "hidden",
          backgroundColor: "rgba(7, 17, 38, 0.58)",
          "&::before": {
            content: '""',
            position: "absolute",
            width: 460,
            height: 460,
            borderRadius: "50%",
            insetInlineEnd: "-18%",
            insetBlockEnd: "-26%",
            background: "radial-gradient(circle, rgba(0,224,198,0.2) 0%, rgba(0,178,255,0.08) 38%, transparent 72%)",
            filter: "blur(16px)",
            animation: "loginOrbDrift 14s ease-in-out infinite",
            pointerEvents: "none",
          },
          "&::after": {
            content: '""',
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            opacity: 0.2,
            backgroundImage: "radial-gradient(rgba(103,217,255,0.26) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "linear-gradient(135deg, transparent 0%, black 42%, transparent 100%)",
          },
          "@keyframes loginOrbDrift": {
            "0%, 100%": { transform: "translate3d(0, 0, 0) scale(1)" },
            "50%": { transform: "translate3d(-10%, -8%, 0) scale(1.1)" },
          },
          "@media (prefers-reduced-motion: reduce)": {
            "&::before": { animation: "none" },
          },
        }}
      >
        <Stack
          direction="row"
          sx={{
            position: "relative",
            zIndex: 1,
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 0.5,
            p: { xs: 2, sm: 3 },
          }}
        >
          <LanguageSwitcher />
          <ThemeToggle />
        </Stack>

        <Box
          sx={{
            position: "relative",
            zIndex: 1,
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            px: { xs: 2, sm: 4, lg: 7 },
            pb: { xs: 3, sm: 6 },
          }}
        >
          <Card
            className="login-form-surface"
            variant="outlined"
            sx={{
              width: "100%",
              maxWidth: 448,
              p: { xs: 2.5, sm: 4.5 },
              borderRadius: 3,
              borderColor: "rgba(103,217,255,0.22)",
              backgroundColor: "rgba(13,27,61,0.92)",
              backgroundImage: "linear-gradient(145deg, rgba(255,255,255,0.12), transparent 32%), linear-gradient(160deg, rgba(13,27,61,0.98), rgba(10,15,35,0.96))",
              boxShadow: "0 24px 70px rgba(0,0,0,0.26), 0 0 0 1px rgba(37,99,235,0.08)",
              transition: "opacity 360ms ease, transform 360ms ease",
              color: "#F8FAFC",
              // Keep the global 44px touch target while allowing the floating
              // labels to own the compact login-field interior.
              "& .MuiInputBase-input": {
                minHeight: "0 !important",
                height: "auto !important",
                minWidth: "0 !important",
              },
              "& .MuiInputLabel-root": {
                color: "rgba(203,213,225,0.78)",
                "&.Mui-focused": { color: "#67D9FF" },
              },
              "& .MuiOutlinedInput-root": {
                backgroundColor: "rgba(7,17,38,0.58)",
                color: "#F8FAFC",
                "& .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(148,163,184,0.3)" },
                "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "rgba(103,217,255,0.6)" },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#00B2FF", borderWidth: 1 },
              },
              "& .MuiOutlinedInput-input": { color: "#F8FAFC", caretColor: "#00B2FF" },
              "& .MuiFormHelperText-root": { color: "rgba(203,213,225,0.72)" },
              "& .MuiFormControlLabel-label": { color: "rgba(203,213,225,0.86)" },
              "& .MuiIconButton-root": { color: "rgba(248,250,252,0.8)" },
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
            }}
          >
              {/* mobile-only brand mark, since the panel above is hidden here */}
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ alignItems: "center", mb: { xs: 3, sm: 4 }, display: { xs: "flex", md: "none" } }}
              >
                <Box className="login-brand-lockup" sx={{ transformOrigin: "center left" }}>
                  <LoginBrandLockup mobile />
                </Box>
              </Stack>

              <Box component="form" onSubmit={onSubmit} noValidate>
                <Stack spacing={{ xs: 2.5, sm: 3 }}>
                  <Stack spacing={0.75}>
                    <Typography
                      variant="h1"
                      sx={{
                        fontSize: { xs: "2rem", sm: "2.35rem" },
                        fontWeight: 800,
                        letterSpacing: "-0.055em",
                        color: "#F8FAFC",
                      }}
                    >
                      {app.name}
                    </Typography>
                    <Typography variant="body1" sx={{ color: "rgba(248,250,252,0.72)", lineHeight: 1.55 }}>
                      {messages.login.subtitle}
                    </Typography>
                    <Box
                      aria-hidden="true"
                      sx={{
                        width: 48,
                        height: 3,
                        mt: 0.5,
                        borderRadius: 999,
                        background: "var(--ds-color-brand-gradient)",
                      }}
                    />
                  </Stack>

                  <Stack spacing={2}>
                    <TextField
                      label={messages.login.username}
                      autoComplete="username"
                      autoFocus
                      fullWidth
                      placeholder={lastUsername || messages.login.placeholderUsername}
                      {...register("username")}
                      error={Boolean(errors.username)}
                      helperText={errors.username?.message}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />

                    <TextField
                      label={messages.login.password}
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      fullWidth
                      placeholder="********"
                      {...register("password")}
                      error={Boolean(errors.password)}
                      helperText={errors.password?.message}
                      slotProps={{
                        inputLabel: { shrink: true },
                        input: {
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                edge="end"
                                onClick={() => setShowPassword((value) => !value)}
                                aria-label={showPassword ? messages.common.hidePassword : messages.common.showPassword}
                              >
                                {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        },
                      }}
                    />

                    <FormControlLabel
                      control={<Switch {...register("rememberMe")} defaultChecked />}
                      label={messages.login.rememberMe}
                      sx={{
                        m: 0,
                        width: "fit-content",
                        color: "text.secondary",
                        "& .MuiFormControlLabel-label": { fontSize: "0.875rem" },
                      }}
                    />

                    <Collapse in={Boolean(serverError)} unmountOnExit>
                      <Alert severity="error" role="alert">
                        {serverError}
                      </Alert>
                    </Collapse>

                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      fullWidth
                      disabled={isPending}
                      endIcon={!isPending ? <ArrowForwardRoundedIcon /> : null}
                      sx={{
                        minHeight: 52,
                        fontSize: 16,
                        fontWeight: 800,
                        background: "var(--ds-color-brand-gradient)",
                        boxShadow: "0 12px 28px rgba(0,178,255,0.2)",
                        transition: "transform 180ms ease, box-shadow 180ms ease, filter 180ms ease",
                        "&:hover": {
                          background: "var(--ds-color-brand-gradient)",
                          filter: "brightness(1.08)",
                          transform: "translateY(-1px)",
                          boxShadow: "0 16px 32px rgba(0,178,255,0.28)",
                        },
                        "&:active": { transform: "translateY(0)" },
                        "@media (prefers-reduced-motion: reduce)": { transition: "none" },
                      }}
                    >
                      {isPending ? (
                        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
                          <Box
                            sx={{
                              width: 16,
                              height: 16,
                              borderRadius: "50%",
                              border: "2px solid",
                              borderColor: (theme) => alpha(theme.palette.primary.contrastText, 0.4),
                              borderTopColor: "primary.contrastText",
                              animation: "spin 0.7s linear infinite",
                              "@keyframes spin": { to: { transform: "rotate(360deg)" } },
                            }}
                          />
                          <span>{messages.login.login}</span>
                        </Stack>
                      ) : (
                        messages.login.login
                      )}
                    </Button>
                  </Stack>
                </Stack>
              </Box>
          </Card>
        </Box>
      </Box>
    </Box>
  );
}
