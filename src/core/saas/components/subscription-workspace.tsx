"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Grid,
  LinearProgress,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import {
  AutoAwesomeRounded,
  CheckRounded,
  LockRounded,
  SavingsRounded,
  SpeedRounded,
  WorkspacePremiumRounded,
} from "@mui/icons-material";
import type { SaaSPlan } from "@prisma/client";
import { useLocale } from "next-intl";
import {
  calculateDurationPrice,
  defaultPricingCatalog,
  pricingStorageKey,
  type BillingDuration,
  type PricingCatalog,
  type PricingPlan,
} from "../pricing";

type UsageRow = { key: string; label: string; current: number; limit: number | null };

type Props = {
  plan: string;
  status: string;
  trialEndsAt: string | null;
  usage: UsageRow[];
};

const accentIcons = {
  info: SpeedRounded,
  success: AutoAwesomeRounded,
  secondary: WorkspacePremiumRounded,
} as const;

function formatMoney(value: number, locale: string) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(value);
}

function readPricingCatalog(): PricingCatalog {
  if (typeof window === "undefined") return defaultPricingCatalog;
  try {
    const value = JSON.parse(window.localStorage.getItem(pricingStorageKey) ?? "null") as PricingCatalog | null;
    if (value && Array.isArray(value.plans) && value.plans.length > 0 && Array.isArray(value.durations) && value.durations.length > 0) return value;
  } catch {
    // Fall back to the built-in demo catalog if local storage is unavailable.
  }
  return defaultPricingCatalog;
}

function statusLabel(status: string, locale: "en" | "ar") {
  if (locale === "ar") {
    return {
      ACTIVE: "نشط",
      TRIALING: "تجريبي",
      SUSPENDED: "موقوف",
      PAST_DUE: "متأخر",
      CANCELED: "ملغى",
    }[status] ?? status.replaceAll("_", " ");
  }
  return status.replaceAll("_", " ");
}

export function SubscriptionWorkspace({ plan, status, trialEndsAt, usage }: Props) {
  const locale = useLocale() === "ar" ? "ar" : "en";
  const isArabic = locale === "ar";
  const [catalog, setCatalog] = useState<PricingCatalog>(defaultPricingCatalog);
  const [selectedDuration, setSelectedDuration] = useState<BillingDuration>("YEARLY");
  const [selectedPlan, setSelectedPlan] = useState<SaaSPlan>((plan as SaaSPlan) || "STARTER");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setCatalog(readPricingCatalog());
  }, []);

  const duration = catalog.durations.find((item) => item.key === selectedDuration) ?? catalog.durations[0];
  const currentPlan = catalog.plans.find((item) => item.plan === plan) ?? catalog.plans[0];
  const statusIsHealthy = status === "ACTIVE" || status === "TRIALING";

  function handlePlanSelect(planOption: PricingPlan) {
    setSelectedPlan(planOption.plan);
    setMessage(
      isArabic
        ? `تم اختيار خطة ${planOption.nameAr} للمعاينة. تغيير الخطة الفعلي يتم بواسطة مدير المنصة.`
        : `${planOption.name} selected for preview. The platform administrator controls the actual plan change.`,
    );
  }

  return (
    <Stack spacing={{ xs: 2, md: 2.5 }}>
      {status === "TRIALING" && trialEndsAt ? (
        <Alert severity="info">
          {isArabic ? "تنتهي الفترة التجريبية في " : "Your trial ends on "}
          {new Date(trialEndsAt).toLocaleDateString(isArabic ? "ar-EG" : "en-EG")}.
        </Alert>
      ) : null}
      {!statusIsHealthy ? (
        <Alert severity="warning">
          {isArabic
            ? "مساحة العمل للقراءة فقط حاليًا. تواصل مع مدير المنصة لإعادة التفعيل."
            : "This workspace is currently read-only. Contact the platform administrator to reactivate it."}
        </Alert>
      ) : null}

      <Card
        variant="glass"
        sx={{
          overflow: "hidden",
          background: "var(--ds-gradient-hero)",
          color: "common.white",
          borderColor: "color-mix(in srgb, var(--mui-palette-primary-main) 34%, transparent)",
          position: "relative",
          "&::after": {
            content: '""',
            position: "absolute",
            width: 300,
            height: 300,
            borderRadius: "50%",
            insetInlineEnd: -90,
            insetBlockStart: -150,
            background: "color-mix(in srgb, #ffffff 16%, transparent)",
            filter: "blur(8px)",
          },
        }}
      >
        <CardContent sx={{ position: "relative", zIndex: 1, p: { xs: 2.25, md: 3 }, "&:last-child": { pb: { xs: 2.25, md: 3 } } }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { xs: "stretch", md: "center" } }}>
            <Stack spacing={1} sx={{ maxWidth: 700 }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <AutoAwesomeRounded fontSize="small" />
                <Typography variant="overline" sx={{ fontWeight: 800, opacity: 0.9 }}>
                  {isArabic ? "خطتك ومساحة نموك" : "Your plan, your runway"}
                </Typography>
              </Stack>
              <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: "-0.04em" }}>
                {isArabic ? "اختر الخطة التي تكبر معك" : "Choose a plan that grows with you"}
              </Typography>
              <Typography sx={{ opacity: 0.86 }}>
                {isArabic ? "قارن الحدود والمزايا والمدد قبل اتخاذ قرارك." : "Compare capacity, features, and billing duration before you decide."}
              </Typography>
            </Stack>
            <Stack spacing={0.75} sx={{ minWidth: { md: 220 }, alignItems: { xs: "flex-start", md: "flex-end" } }}>
              <Chip
                icon={<LockRounded />}
                label={isArabic ? "بيانات تجريبية بدون دفع" : "Demo pricing, no payment"}
                sx={{ color: "common.white", bgcolor: "rgba(255,255,255,0.14)", border: "1px solid rgba(255,255,255,0.28)" }}
              />
              <Typography variant="caption" sx={{ opacity: 0.76 }}>
                {isArabic ? "يتم حفظ تعديلات الإدارة محليًا لهذا العرض." : "Admin pricing changes are saved locally for this demo."}
              </Typography>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ alignItems: { xs: "stretch", sm: "center" }, justifyContent: "space-between" }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 900 }}>
            {isArabic ? "خطط مرنة لكل مرحلة" : "Flexible plans for every stage"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {isArabic ? "الأسعار قابلة للتعديل من مركز إدارة المنصة." : "Prices are managed from the platform administration center."}
          </Typography>
        </Box>
        <ToggleButtonGroup
          exclusive
          value={selectedDuration}
          onChange={(_, value: BillingDuration | null) => value && setSelectedDuration(value)}
          size="small"
          aria-label={isArabic ? "مدة الاشتراك" : "Subscription duration"}
        >
          {catalog.durations.map((item) => (
            <ToggleButton key={item.key} value={item.key} sx={{ px: { xs: 1.25, sm: 2 }, gap: 0.75 }}>
              {isArabic ? item.labelAr : item.label}
              {item.discount ? <Chip size="small" color="success" label={`-${item.discount}%`} /> : null}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      {message ? <Alert severity="success" onClose={() => setMessage(null)}>{message}</Alert> : null}

      <Grid container spacing={1.75} sx={{ alignItems: "stretch" }}>
        {catalog.plans.map((planOption) => {
          const Icon = accentIcons[planOption.accent];
          const calculated = calculateDurationPrice(planOption.monthlyPrice, duration);
          const isCurrent = planOption.plan === plan;
          const isSelected = planOption.plan === selectedPlan;
          return (
            <Grid key={planOption.plan} size={{ xs: 12, md: 4 }}>
              <Card
                variant={planOption.popular ? "glass" : "outlined"}
                sx={{
                  height: "100%",
                  position: "relative",
                  borderColor: planOption.popular ? "color-mix(in srgb, var(--mui-palette-success-main) 45%, var(--mui-palette-divider))" : undefined,
                  boxShadow: isSelected ? "0 0 0 3px color-mix(in srgb, var(--mui-palette-primary-main) 18%, transparent), var(--ds-elevation-raised)" : undefined,
                }}
              >
                {planOption.popular ? (
                  <Chip color="success" icon={<AutoAwesomeRounded />} label={isArabic ? planOption.eyebrowAr : planOption.eyebrow} sx={{ position: "absolute", insetInlineEnd: 16, insetBlockStart: 16, fontWeight: 800 }} />
                ) : null}
                <CardContent sx={{ display: "flex", flexDirection: "column", height: "100%", p: { xs: 2.25, md: 2.5 }, "&:last-child": { pb: { xs: 2.25, md: 2.5 } } }}>
                  <Stack spacing={1.75} sx={{ height: "100%" }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                      <Box sx={{ width: 42, height: 42, borderRadius: "14px", display: "grid", placeItems: "center", color: `${planOption.accent}.main`, bgcolor: `${planOption.accent}.light`, border: "1px solid", borderColor: `${planOption.accent}.main` }}>
                        <Icon fontSize="small" />
                      </Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800 }}>
                          {isArabic ? planOption.eyebrowAr : planOption.eyebrow}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 900 }}>{isArabic ? planOption.nameAr : planOption.name}</Typography>
                      </Box>
                    </Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ minHeight: 42 }}>
                      {isArabic ? planOption.descriptionAr : planOption.description}
                    </Typography>
                    <Box>
                      <Typography variant="h3" sx={{ fontWeight: 950, letterSpacing: "-0.05em" }}>{formatMoney(calculated.total, locale)}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {isArabic ? `لـ ${duration.months} ${duration.months === 1 ? "شهر" : "أشهر"}` : `for ${duration.months} ${duration.months === 1 ? "month" : "months"}`}
                        {duration.discount ? ` • ${isArabic ? `خصم ${duration.discount}%` : `${duration.discount}% saved`}` : ""}
                      </Typography>
                    </Box>
                    <Divider />
                    <Stack spacing={1} sx={{ flex: 1 }}>
                      {(isArabic ? planOption.featuresAr : planOption.features).map((feature) => (
                        <Stack key={feature} direction="row" spacing={0.75} sx={{ alignItems: "flex-start" }}>
                          <CheckRounded color="success" sx={{ fontSize: 18, mt: 0.1 }} />
                          <Typography variant="body2">{feature}</Typography>
                        </Stack>
                      ))}
                    </Stack>
                    <Button
                      fullWidth
                      variant={isCurrent ? "outlined" : planOption.popular ? "contained" : "outlined"}
                      color={planOption.popular ? "success" : "primary"}
                      onClick={() => handlePlanSelect(planOption)}
                    >
                      {isCurrent ? (isArabic ? "خطتك الحالية" : "Current plan") : isSelected ? (isArabic ? "تم الاختيار" : "Selected") : (isArabic ? "اختيار الخطة" : "Select plan")}
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      <Grid container spacing={1.75}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card variant="outlined" sx={{ height: "100%" }}>
            <CardContent>
              <Stack spacing={1.5}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                  <Box>
                    <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800 }}>{isArabic ? "الخطة الحالية" : "Current plan"}</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900 }}>{isArabic ? currentPlan.nameAr : currentPlan.name}</Typography>
                  </Box>
                  <Chip color={statusIsHealthy ? "success" : "warning"} label={statusLabel(status, locale)} />
                </Stack>
                <Typography color="text.secondary">{isArabic ? currentPlan.descriptionAr : currentPlan.description}</Typography>
                <Typography variant="body2" color="text.secondary">{isArabic ? "كود الخطة" : "Plan code"}: {plan}</Typography>
                <Alert severity="info" icon={<SavingsRounded />}>{isArabic ? "يمكن لمدير المنصة تغيير الخطة دون حذف أي بيانات." : "The platform administrator can change the plan without deleting business data."}</Alert>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Card variant="outlined">
            <CardContent>
              <Stack spacing={1.5}>
                <Typography variant="h6" sx={{ fontWeight: 900 }}>{isArabic ? "استخدام مساحة العمل" : "Workspace usage"}</Typography>
                {usage.map((row) => {
                  const progress = row.limit === null ? 0 : Math.min(100, (row.current / Math.max(row.limit, 1)) * 100);
                  return (
                    <Stack key={row.key} spacing={0.75}>
                      <Stack direction="row" sx={{ justifyContent: "space-between" }}>
                        <Typography variant="body2">{row.label}</Typography>
                        <Typography dir="ltr" variant="body2" sx={{ fontWeight: 800 }}>{row.current} / {row.limit ?? (isArabic ? "غير محدود" : "Unlimited")}</Typography>
                      </Stack>
                      {row.limit !== null ? <LinearProgress variant="determinate" value={progress} sx={{ height: 8, borderRadius: "999px" }} /> : <Typography variant="caption" color="text.secondary">{isArabic ? "بدون حد للخطة" : "No plan limit"}</Typography>}
                    </Stack>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
