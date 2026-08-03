"use client";

import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { AutoAwesomeRounded, RestartAltRounded, SaveRounded, TuneRounded } from "@mui/icons-material";
import { useLocale } from "next-intl";
import { WorkspaceSurface } from "@/shared/ui/workspace-surface";
import {
  calculateDurationPrice,
  defaultPricingCatalog,
  pricingStorageKey,
  type BillingDuration,
  type PricingCatalog,
} from "../pricing";

function readPricingCatalog(): PricingCatalog {
  if (typeof window === "undefined") return defaultPricingCatalog;
  try {
    const value = JSON.parse(window.localStorage.getItem(pricingStorageKey) ?? "null") as PricingCatalog | null;
    if (value && Array.isArray(value.plans) && Array.isArray(value.durations)) return value;
  } catch {
    // Keep the demo usable if local storage is disabled or malformed.
  }
  return defaultPricingCatalog;
}

export function PricingStudio() {
  const locale = useLocale() === "ar" ? "ar" : "en";
  const isArabic = locale === "ar";
  const [catalog, setCatalog] = useState<PricingCatalog>(defaultPricingCatalog);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setCatalog(readPricingCatalog());
  }, []);

  function updatePlanPrice(plan: string, value: string) {
    const monthlyPrice = Math.max(0, Number(value) || 0);
    setCatalog((current) => ({
      ...current,
      plans: current.plans.map((item) => item.plan === plan ? { ...item, monthlyPrice } : item),
    }));
  }

  function updateDiscount(duration: BillingDuration, value: string) {
    const discount = Math.max(0, Math.min(100, Number(value) || 0));
    setCatalog((current) => ({
      ...current,
      durations: current.durations.map((item) => item.key === duration ? { ...item, discount } : item),
    }));
  }

  function saveCatalog() {
    window.localStorage.setItem(pricingStorageKey, JSON.stringify(catalog));
    setMessage(isArabic ? "تم تطبيق كتالوج الأسعار التجريبي." : "Demo pricing catalog applied successfully.");
  }

  function resetCatalog() {
    setCatalog(defaultPricingCatalog);
    window.localStorage.removeItem(pricingStorageKey);
    setMessage(isArabic ? "تمت استعادة الأسعار الافتراضية." : "Default pricing restored.");
  }

  return (
    <WorkspaceSurface
      title={isArabic ? "استوديو الأسعار" : "Pricing Studio"}
      description={isArabic ? "تحكم في أسعار الخطط وخصومات المدد من مكان واحد." : "Control plan prices and duration discounts from one place."}
      actions={
        <>
          <Button size="small" variant="outlined" startIcon={<RestartAltRounded />} onClick={resetCatalog}>
            {isArabic ? "استعادة" : "Reset"}
          </Button>
          <Button size="small" variant="contained" startIcon={<SaveRounded />} onClick={saveCatalog}>
            {isArabic ? "تطبيق الأسعار" : "Apply pricing"}
          </Button>
        </>
      }
    >
      <Stack spacing={2} sx={{ p: { xs: 1.75, md: 2.25 } }}>
        <Alert severity="info" icon={<TuneRounded />}>
          {isArabic
            ? "هذه إعدادات تجريبية محفوظة في المتصفح فقط. اربطها ببوابة الدفع قبل الإطلاق التجاري."
            : "These are browser-local demo settings. Connect them to a billing provider before commercial launch."}
        </Alert>

        {message ? <Alert severity="success" onClose={() => setMessage(null)}>{message}</Alert> : null}

        <Grid container spacing={1.5}>
          {catalog.plans.map((plan) => (
            <Grid key={plan.plan} size={{ xs: 12, md: 4 }}>
              <Card variant={plan.popular ? "glass" : "outlined"} sx={{ height: "100%", borderColor: plan.popular ? "success.main" : undefined }}>
                <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                  <Stack spacing={1.5}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
                      <Box>
                        <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 800 }}>
                          {isArabic ? plan.nameAr : plan.name}
                        </Typography>
                        <Typography variant="subtitle1" sx={{ fontWeight: 900 }}>
                          {isArabic ? plan.descriptionAr : plan.description}
                        </Typography>
                      </Box>
                      {plan.popular ? <Chip color="success" icon={<AutoAwesomeRounded />} label={isArabic ? "الأكثر ترشيحًا" : "Recommended"} /> : null}
                    </Stack>
                    <TextField
                      label={isArabic ? "السعر الشهري" : "Monthly price"}
                      type="number"
                      value={plan.monthlyPrice}
                      onChange={(event) => updatePlanPrice(plan.plan, event.target.value)}
                      slotProps={{ input: { startAdornment: <InputAdornment position="start">EGP</InputAdornment>, inputProps: { min: 0, step: 1 } } }}
                    />
                    <Stack spacing={0.75}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800 }}>
                        {isArabic ? "المزايا" : "Included"}
                      </Typography>
                      {plan.features.map((feature, index) => (
                        <Typography key={feature} variant="caption">
                          • {isArabic ? plan.featuresAr[index] : feature}
                        </Typography>
                      ))}
                    </Stack>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Stack direction={{ xs: "column", md: "row" }} spacing={1.5}>
          {catalog.durations.map((duration) => (
            <Card key={duration.key} variant="outlined" sx={{ flex: 1 }}>
              <CardContent sx={{ p: 1.75, "&:last-child": { pb: 1.75 } }}>
                <Stack spacing={1}>
                  <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 900 }}>
                      {isArabic ? duration.labelAr : duration.label}
                    </Typography>
                    <Chip size="small" color={duration.discount ? "success" : "default"} label={duration.discount ? `-${duration.discount}%` : (isArabic ? "بدون خصم" : "No discount")} />
                  </Stack>
                  <TextField
                    label={isArabic ? "نسبة الخصم" : "Discount"}
                    type="number"
                    value={duration.discount}
                    onChange={(event) => updateDiscount(duration.key, event.target.value)}
                    slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment>, inputProps: { min: 0, max: 100, step: 1 } } }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {isArabic
                      ? `${duration.months} شهر • مثال Basic: ${calculateDurationPrice(catalog.plans[0].monthlyPrice, duration).total.toLocaleString("ar-EG")} جنيه`
                      : `${duration.months} month(s) • Basic example: EGP ${calculateDurationPrice(catalog.plans[0].monthlyPrice, duration).total.toLocaleString("en-EG")}`}
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Stack>
    </WorkspaceSurface>
  );
}
