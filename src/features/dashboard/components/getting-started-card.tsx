"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import {
  ArrowForwardRounded,
  AutoAwesomeRounded,
  CheckCircleOutlineRounded,
  CheckCircleRounded,
  CloseRounded,
  GroupsRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  PointOfSaleRounded,
  RadioButtonUncheckedRounded,
  TipsAndUpdatesOutlined,
} from "@mui/icons-material";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  LinearProgress,
  List,
  ListItem,
  Stack,
  Typography,
} from "@mui/material";
import type { Locale } from "@/shared/config/translations";

type GettingStartedCardProps = {
  locale: Locale;
};

type Step = {
  title: string;
  description: string;
  action: string;
  href: string;
  icon: ComponentType<{ sx?: object }>;
};

type SetupProgress = {
  activeStep: number;
  completed: number[];
};

const copy = {
  en: {
    badge: "Guided setup",
    title: "Let’s get your workspace ready",
    description:
      "I’ll keep the setup focused. Complete one step, then come back for the next best action.",
    dismiss: "Hide guided setup",
    nextAction: "Your next best action",
    stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
    completeCount: (count: number, total: number) => `${count} of ${total} complete`,
    continue: "Continue with this step",
    askGuide: "Walk me through it",
    markDone: "Mark step complete",
    completed: "Complete",
    current: "In progress",
    upcoming: "Up next",
    tipTitle: "You stay in control",
    tip: "The guide can explain each screen and take you there. It never saves data without your confirmation.",
    guidePrompt: (step: Step) =>
      `Guide me through “${step.title}”. Explain what I should prepare, then take me to the right screen when I’m ready.`,
    steps: [
      {
        title: "Add products",
        description: "Create the medicine catalog you sell.",
        action: "Open product setup",
        href: "/products/new",
        icon: Inventory2Rounded,
      },
      {
        title: "Add a contact",
        description: "Save a customer or supplier once.",
        action: "Add a customer or supplier",
        href: "/parties/new",
        icon: GroupsRounded,
      },
      {
        title: "Receive stock",
        description: "Add the first batch and expiry date.",
        action: "Record incoming stock",
        href: "/batches/new",
        icon: LocalShippingRounded,
      },
      {
        title: "Record a sale",
        description: "Keep sales and stock in one place.",
        action: "Open sales",
        href: "/sales",
        icon: PointOfSaleRounded,
      },
    ] satisfies Step[],
  },
  ar: {
    badge: "إعداد موجّه",
    title: "نجهّز مساحة العمل معًا",
    description:
      "هركّز معاك على خطوة واحدة كل مرة. خلّص الخطوة وارجع لي عشان أوجّهك للخطوة التالية.",
    dismiss: "إخفاء الإعداد الموجّه",
    nextAction: "أفضل خطوة تالية",
    stepOf: (step: number, total: number) => `الخطوة ${step} من ${total}`,
    completeCount: (count: number, total: number) => `تم إنجاز ${count} من ${total}`,
    continue: "ابدأ هذه الخطوة",
    askGuide: "خلّيني أمشي معاك",
    markDone: "تحديد الخطوة كمكتملة",
    completed: "مكتملة",
    current: "جارية الآن",
    upcoming: "التالية",
    tipTitle: "أنت المتحكم",
    tip: "المساعد يشرح لك كل شاشة ويفتحها لك. لن يحفظ أي بيانات بدون تأكيدك.",
    guidePrompt: (step: Step) =>
      `ساعدني في تنفيذ خطوة «${step.title}». اشرح لي ما الذي أجهزه أولًا، ثم افتح لي الشاشة المناسبة عندما أكون مستعدًا.`,
    steps: [
      {
        title: "أضف الأصناف",
        description: "أنشئ كتالوج المنتجات التي تبيعها.",
        action: "فتح إعداد الأصناف",
        href: "/products/new",
        icon: Inventory2Rounded,
      },
      {
        title: "أضف جهة اتصال",
        description: "احفظ بيانات عميل أو مورد مرة واحدة.",
        action: "إضافة عميل أو مورد",
        href: "/parties/new",
        icon: GroupsRounded,
      },
      {
        title: "سجل الوارد",
        description: "أضف أول دفعة وتاريخ الصلاحية.",
        action: "تسجيل الوارد",
        href: "/batches/new",
        icon: LocalShippingRounded,
      },
      {
        title: "سجل أول بيع",
        description: "تابع المبيعات والمخزون في مكان واحد.",
        action: "فتح المبيعات",
        href: "/sales",
        icon: PointOfSaleRounded,
      },
    ] satisfies Step[],
  },
} as const;

const dismissedKey = "pharmacy-crm:getting-started:dismissed";
const progressKey = "pharmacy-crm:getting-started:progress";

function readProgress(stepCount: number): SetupProgress {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(progressKey) ?? "null") as Partial<SetupProgress> | null;
    const completed = Array.isArray(parsed?.completed)
      ? parsed.completed.filter((value): value is number => Number.isInteger(value) && value >= 0 && value < stepCount)
      : [];
    const activeStep = Number.isInteger(parsed?.activeStep)
      ? Math.min(Math.max(parsed!.activeStep as number, 0), stepCount - 1)
      : 0;
    return { activeStep, completed: [...new Set(completed)] };
  } catch {
    return { activeStep: 0, completed: [] };
  }
}

export function GettingStartedCard({ locale }: GettingStartedCardProps) {
  const [visible, setVisible] = useState(false);
  const content = copy[locale];
  const [progress, setProgress] = useState<SetupProgress>(() => ({
    activeStep: 0,
    completed: [],
  }));

  useEffect(() => {
    setVisible(window.localStorage.getItem(dismissedKey) !== "1");
    setProgress(readProgress(content.steps.length));
  }, [content.steps.length]);

  const activeIndex = Math.min(progress.activeStep, content.steps.length - 1);
  const activeStep = content.steps[activeIndex];
  const completedCount = progress.completed.length;
  const progressValue = (activeIndex / Math.max(content.steps.length - 1, 1)) * 100;
  const ActiveIcon = activeStep.icon;

  const persistProgress = (next: SetupProgress) => {
    setProgress(next);
    window.localStorage.setItem(progressKey, JSON.stringify(next));
  };

  const dismiss = () => {
    window.localStorage.setItem(dismissedKey, "1");
    setVisible(false);
  };

  const openGuide = () => {
    window.dispatchEvent(
      new CustomEvent("zainx:open-assistant", {
        detail: {
          prompt: content.guidePrompt(activeStep),
          href: activeStep.href,
          label: activeStep.action,
        },
      }),
    );
  };

  const startStep = () => {
    persistProgress({ ...progress, activeStep: activeIndex });
  };

  const completeStep = () => {
    const completed = [...new Set([...progress.completed, activeIndex])];
    const nextActiveStep = Math.min(activeIndex + 1, content.steps.length - 1);
    persistProgress({ activeStep: nextActiveStep, completed });
  };

  const stepStatus = (index: number) => {
    if (progress.completed.includes(index)) return content.completed;
    if (index === activeIndex) return content.current;
    return content.upcoming;
  };

  if (!visible) return null;

  return (
    <Card
      component="section"
      aria-labelledby="getting-started-title"
      aria-describedby="getting-started-description"
      variant="outlined"
      sx={{
        overflow: "hidden",
        borderColor: "color-mix(in srgb, var(--mui-palette-primary-main) 28%, var(--mui-palette-divider))",
        backgroundColor: "background.paper",
        backgroundImage: "none",
        boxShadow: "var(--ds-elevation-raised)",
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: { xs: 2, md: 2.5 } } }}>
        <Stack spacing={{ xs: 2, md: 2.5 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start", justifyContent: "space-between" }}>
            <Stack spacing={0.75} sx={{ minWidth: 0 }}>
              <Chip
                icon={<AutoAwesomeRounded />}
                label={content.badge}
                color="primary"
                variant="outlined"
                sx={{ alignSelf: "flex-start", fontWeight: 800 }}
              />
              <Typography id="getting-started-title" variant="h6" sx={{ fontWeight: 850, letterSpacing: "-0.02em" }}>
                {content.title}
              </Typography>
              <Typography id="getting-started-description" variant="body2" color="text.secondary" sx={{ maxWidth: 720, lineHeight: 1.6 }}>
                {content.description}
              </Typography>
            </Stack>
            <IconButton onClick={dismiss} aria-label={content.dismiss} size="small" sx={{ flexShrink: 0 }}>
              <CloseRounded fontSize="small" />
            </IconButton>
          </Stack>

          <Stack spacing={0.75} aria-label={content.stepOf(activeIndex + 1, content.steps.length)}>
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Typography variant="overline" sx={{ color: "primary.main", fontWeight: 850, letterSpacing: "0.08em", lineHeight: 1.2 }}>
                {content.stepOf(activeIndex + 1, content.steps.length)}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 750 }}>
                {content.completeCount(completedCount, content.steps.length)}
              </Typography>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={progressValue}
              aria-valuetext={content.stepOf(activeIndex + 1, content.steps.length)}
              sx={{ height: 7, borderRadius: 999, bgcolor: "action.hover", "& .MuiLinearProgress-bar": { borderRadius: 999 } }}
            />
          </Stack>

          <Box
            sx={{
              p: { xs: 1.5, sm: 2 },
              borderRadius: 2,
              border: "1px solid",
              borderColor: "color-mix(in srgb, var(--mui-palette-primary-main) 30%, var(--mui-palette-divider))",
              bgcolor: "color-mix(in srgb, var(--mui-palette-primary-main) 6%, var(--mui-palette-background-paper))",
            }}
          >
            <Stack spacing={1.75}>
              <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
                <Avatar
                  variant="rounded"
                  sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 1.5, bgcolor: "primary.main", color: "primary.contrastText" }}
                >
                  <ActiveIcon sx={{ fontSize: 22 }} />
                </Avatar>
                <Stack spacing={0.35} sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="primary.main" sx={{ fontWeight: 850, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                    {content.nextAction}
                  </Typography>
                  <Typography variant="subtitle1" sx={{ fontWeight: 850, lineHeight: 1.25 }}>
                    {activeStep.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                    {activeStep.description}
                  </Typography>
                </Stack>
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                <Button
                  component={Link}
                  href={activeStep.href}
                  onClick={startStep}
                  variant="contained"
                  fullWidth
                  endIcon={<ArrowForwardRounded sx={{ transform: locale === "ar" ? "scaleX(-1)" : undefined }} />}
                  sx={{ minHeight: 48, fontWeight: 800, justifyContent: "space-between", px: 1.5 }}
                >
                  {content.continue}
                </Button>
                <Button
                  type="button"
                  variant="outlined"
                  fullWidth
                  onClick={openGuide}
                  startIcon={<AutoAwesomeRounded />}
                  sx={{ minHeight: 48, fontWeight: 800, borderColor: "divider" }}
                >
                  {content.askGuide}
                </Button>
              </Stack>

              {!progress.completed.includes(activeIndex) ? (
                <Button
                  type="button"
                  variant="text"
                  size="small"
                  onClick={completeStep}
                  startIcon={<CheckCircleOutlineRounded />}
                  sx={{ alignSelf: "flex-start", minHeight: 40, px: 0.5, fontWeight: 750 }}
                >
                  {content.markDone}
                </Button>
              ) : null}
            </Stack>
          </Box>

          <Divider />

          <List disablePadding aria-label={content.stepOf(1, content.steps.length)}>
            {content.steps.map((step, index) => {
              const complete = progress.completed.includes(index);
              const current = activeIndex === index;
              return (
                <ListItem key={step.href} disableGutters sx={{ py: 0.55 }}>
                  <Stack direction="row" spacing={1.25} sx={{ width: "100%", alignItems: "center", minWidth: 0 }}>
                    {complete ? (
                      <CheckCircleRounded sx={{ flexShrink: 0, fontSize: 22, color: "success.main" }} aria-hidden="true" />
                    ) : current ? (
                      <RadioButtonUncheckedRounded sx={{ flexShrink: 0, fontSize: 22, color: "primary.main" }} aria-hidden="true" />
                    ) : (
                      <RadioButtonUncheckedRounded sx={{ flexShrink: 0, fontSize: 22, color: "text.disabled" }} aria-hidden="true" />
                    )}
                    <Stack spacing={0.15} sx={{ minWidth: 0, flex: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: current ? 800 : 650, color: current ? "text.primary" : "text.secondary" }} noWrap>
                        {index + 1}. {step.title}
                      </Typography>
                      <Typography variant="caption" color={complete ? "success.main" : current ? "primary.main" : "text.disabled"} sx={{ fontWeight: 750 }}>
                        {stepStatus(index)}
                      </Typography>
                    </Stack>
                    {current ? <Chip label={content.current} color="primary" size="small" variant="outlined" sx={{ fontWeight: 750 }} /> : null}
                  </Stack>
                </ListItem>
              );
            })}
          </List>

          <Stack direction="row" spacing={0.75} sx={{ alignItems: "flex-start", color: "text.secondary" }}>
            <TipsAndUpdatesOutlined sx={{ flexShrink: 0, mt: 0.15, fontSize: 18, color: "secondary.main" }} />
            <Typography variant="caption" sx={{ lineHeight: 1.55 }}>
              <Box component="span" sx={{ fontWeight: 800, color: "text.primary" }}>{content.tipTitle}: </Box>
              {content.tip}
            </Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
