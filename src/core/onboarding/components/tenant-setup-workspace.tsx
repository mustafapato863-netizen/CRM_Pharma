"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CheckCircleOutlineRounded, RocketLaunchRounded, SettingsSuggestRounded } from "@mui/icons-material";
import { Alert, Button, Card, CardContent, Chip, Grid, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { completeTenantSetupAction } from "../actions/setup-actions";
import { getIndustryTemplate } from "../templates";
import type { IndustryProfile, OperatingMode } from "@prisma/client";

type Props = {
  locale: "en" | "ar";
  initial: {
    industryProfile: IndustryProfile;
    operatingMode: OperatingMode;
    currency: string;
    timezone: string;
    defaultLocale: string;
    completed: boolean;
  };
};

const labels = {
  en: {
    title: "Company setup",
    intro: "Choose an operating profile and we will prepare the right modules, categories, units, and first warehouse.",
    industry: "Industry profile",
    size: "Company size",
    mode: "Operating mode",
    currency: "Currency",
    timezone: "Timezone",
    locale: "Default language",
    warehouse: "First warehouse",
    save: "Apply setup",
    saved: "Setup applied. Your workspace is ready.",
    preview: "Template preview",
    modules: "Modules",
    categories: "Categories",
    completed: "Setup completed",
  },
  ar: {
    title: "إعداد الشركة",
    intro: "اختر طبيعة العمل وسنجهز الوحدات والتصنيفات والوحدات والمستودع الأول تلقائيًا.",
    industry: "نوع الصناعة",
    size: "حجم الشركة",
    mode: "نمط التشغيل",
    currency: "العملة",
    timezone: "المنطقة الزمنية",
    locale: "اللغة الافتراضية",
    warehouse: "المستودع الأول",
    save: "تطبيق الإعداد",
    saved: "تم تطبيق الإعداد وأصبحت مساحة العمل جاهزة.",
    preview: "معاينة القالب",
    modules: "الوحدات",
    categories: "التصنيفات",
    completed: "تم إكمال الإعداد",
  },
} as const;

const industryOptions: Array<{ value: IndustryProfile; en: string; ar: string }> = [
  { value: "PHARMACY", en: "Pharmacy", ar: "صيدلية" },
  { value: "FOOD_MANUFACTURING", en: "Food / meat manufacturing", ar: "تصنيع غذائي / لحوم" },
  { value: "GENERAL_MANUFACTURING", en: "General manufacturing", ar: "تصنيع عام" },
  { value: "WHOLESALE", en: "Wholesale and distribution", ar: "جملة وتوزيع" },
  { value: "RETAIL", en: "Retail", ar: "تجزئة" },
  { value: "RESTAURANT", en: "Restaurant and food service", ar: "مطاعم وخدمات غذائية" },
  { value: "GENERAL", en: "General business", ar: "نشاط عام" },
];

export function TenantSetupWorkspace({ locale, initial }: Props) {
  const text = labels[locale];
  const router = useRouter();
  const [industryProfile, setIndustryProfile] = useState<IndustryProfile>(initial.industryProfile);
  const [companySize, setCompanySize] = useState<"MICRO" | "SMALL" | "MEDIUM">("SMALL");
  const [operatingMode, setOperatingMode] = useState<OperatingMode>(initial.operatingMode);
  const [currency, setCurrency] = useState(initial.currency);
  const [timezone, setTimezone] = useState(initial.timezone);
  const [defaultLocale, setDefaultLocale] = useState<"en" | "ar">(initial.defaultLocale === "ar" ? "ar" : "en");
  const [warehouseName, setWarehouseName] = useState(locale === "ar" ? "المستودع الرئيسي" : "Main Warehouse");
  const [notice, setNotice] = useState<{ severity: "success" | "error"; text: string } | null>(null);
  const template = getIndustryTemplate(industryProfile);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await completeTenantSetupAction({ industryProfile, companySize, operatingMode, currency, timezone, defaultLocale, warehouseName });
    setNotice({ severity: result.success ? "success" : "error", text: result.success ? text.saved : result.error });
    if (result.success) router.refresh();
  };

  return (
    <Stack spacing={2.25}>
      {notice ? <Alert severity={notice.severity} onClose={() => setNotice(null)}>{notice.text}</Alert> : null}
      {initial.completed ? <Alert icon={<CheckCircleOutlineRounded />} severity="info">{text.completed}</Alert> : null}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper component="form" onSubmit={submit} variant="outlined" sx={{ p: { xs: 1.5, md: 2.25 } }}>
            <Stack spacing={1.75}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}><RocketLaunchRounded color="primary" /><Typography variant="h6" sx={{ fontWeight: 850 }}>{text.title}</Typography></Stack>
              <Typography variant="body2" color="text.secondary">{text.intro}</Typography>
              <TextField select fullWidth label={text.industry} value={industryProfile} onChange={(event) => setIndustryProfile(event.target.value as IndustryProfile)}>{industryOptions.map((option) => <MenuItem key={option.value} value={option.value}>{locale === "ar" ? option.ar : option.en}</MenuItem>)}</TextField>
              <Stack direction={{ xs: "column", md: "row" }} spacing={1.25}>
                <TextField select fullWidth label={text.size} value={companySize} onChange={(event) => setCompanySize(event.target.value as "MICRO" | "SMALL" | "MEDIUM")}><MenuItem value="MICRO">Micro</MenuItem><MenuItem value="SMALL">Small</MenuItem><MenuItem value="MEDIUM">Medium</MenuItem></TextField>
                <TextField select fullWidth label={text.mode} value={operatingMode} onChange={(event) => setOperatingMode(event.target.value as OperatingMode)}><MenuItem value="BASIC">Basic</MenuItem><MenuItem value="ADVANCED">Advanced</MenuItem></TextField>
              </Stack>
              <Stack direction={{ xs: "column", md: "row" }} spacing={1.25}>
                <TextField fullWidth label={text.currency} value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} slotProps={{ htmlInput: { maxLength: 3 } }} />
                <TextField fullWidth label={text.timezone} value={timezone} onChange={(event) => setTimezone(event.target.value)} />
              </Stack>
              <Stack direction={{ xs: "column", md: "row" }} spacing={1.25}>
                <TextField select fullWidth label={text.locale} value={defaultLocale} onChange={(event) => setDefaultLocale(event.target.value as "en" | "ar")}><MenuItem value="en">English</MenuItem><MenuItem value="ar">العربية</MenuItem></TextField>
                <TextField fullWidth label={text.warehouse} value={warehouseName} onChange={(event) => setWarehouseName(event.target.value)} />
              </Stack>
              <Button type="submit" variant="contained" startIcon={<SettingsSuggestRounded />}>{text.save}</Button>
            </Stack>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Card variant="outlined" sx={{ height: "100%" }}><CardContent><Stack spacing={1.5}><Typography variant="h6" sx={{ fontWeight: 850 }}>{text.preview}</Typography><Typography variant="subtitle2">{text.modules}</Typography><Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: "wrap" }}>{template.modules.map((module) => <Chip key={module} size="small" label={module} />)}</Stack><Typography variant="subtitle2" sx={{ mt: 1 }}>{text.categories}</Typography><Stack spacing={0.75}>{template.categories.map((category) => <Typography key={category.slug} variant="body2" color="text.secondary">{category.name}</Typography>)}</Stack></Stack></CardContent></Card>
        </Grid>
      </Grid>
    </Stack>
  );
}
