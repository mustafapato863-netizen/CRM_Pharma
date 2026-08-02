"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import {
  ArrowForwardRounded,
  CheckCircleOutlineRounded,
  CloseRounded,
  GroupsRounded,
  Inventory2Rounded,
  LocalShippingRounded,
  PointOfSaleRounded,
  TipsAndUpdatesOutlined,
} from "@mui/icons-material";
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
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

const copy = {
  en: {
    badge: "Getting started",
    title: "Set up your pharmacy in a few simple steps",
    description:
      "Follow this short path to build your catalog, connect your contacts, and start tracking stock with confidence.",
    dismiss: "Hide getting started guide",
    tipTitle: "Helpful shortcut",
    tip: "Press Ctrl / from anywhere to find a screen or workflow instantly.",
    steps: [
      {
        title: "Add products",
        description: "Create the medicine catalog you sell.",
        action: "Open catalog",
        href: "/products/new",
        icon: Inventory2Rounded,
      },
      {
        title: "Add a contact",
        description: "Save a customer or supplier once.",
        action: "Add contact",
        href: "/parties/new",
        icon: GroupsRounded,
      },
      {
        title: "Receive stock",
        description: "Add the first batch and expiry date.",
        action: "Add batch",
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
    badge: "بداية الاستخدام",
    title: "جهز الصيدلية في خطوات بسيطة",
    description:
      "اتبع المسار المختصر ده لإضافة الأصناف والعملاء والموردين ومتابعة المخزون بسهولة.",
    dismiss: "إخفاء دليل البداية",
    tipTitle: "اختصار مفيد",
    tip: "اضغط Ctrl / من أي شاشة للبحث عن أي قسم أو عملية بسرعة.",
    steps: [
      {
        title: "أضف الأصناف",
        description: "أنشئ كتالوج الأدوية التي تبيعها.",
        action: "فتح الأصناف",
        href: "/products/new",
        icon: Inventory2Rounded,
      },
      {
        title: "أضف جهة اتصال",
        description: "احفظ بيانات عميل أو مورد مرة واحدة.",
        action: "إضافة جهة",
        href: "/parties/new",
        icon: GroupsRounded,
      },
      {
        title: "سجل الوارد",
        description: "أضف أول دفعة وتاريخ الصلاحية.",
        action: "إضافة دفعة",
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

export function GettingStartedCard({ locale }: GettingStartedCardProps) {
  const [visible, setVisible] = useState(false);
  const content = copy[locale];

  useEffect(() => {
    setVisible(window.localStorage.getItem(dismissedKey) !== "1");
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    window.localStorage.setItem(dismissedKey, "1");
    setVisible(false);
  };

  return (
    <Card
      component="section"
      aria-labelledby="getting-started-title"
      variant="glass"
      sx={{
        overflow: "visible",
        borderColor:
          "color-mix(in srgb, var(--mui-palette-primary-main) 22%, var(--mui-palette-divider))",
        backgroundImage:
          "linear-gradient(120deg, color-mix(in srgb, var(--mui-palette-primary-main) 8%, transparent), color-mix(in srgb, var(--mui-palette-secondary-main) 5%, transparent) 52%, transparent)",
      }}
    >
      <CardContent
        sx={{
          p: { xs: 2, md: 2.5 },
          "&:last-child": { pb: { xs: 2, md: 2.5 } },
        }}
      >
        <Stack spacing={2}>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
          >
            <Stack spacing={0.75} sx={{ minWidth: 0 }}>
              <Chip
                icon={<TipsAndUpdatesOutlined />}
                label={content.badge}
                color="primary"
                variant="outlined"
                sx={{ alignSelf: "flex-start", fontWeight: 800 }}
              />
              <Typography
                id="getting-started-title"
                variant="h6"
                sx={{ fontWeight: 850, letterSpacing: "-0.02em" }}
              >
                {content.title}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 760 }}>
                {content.description}
              </Typography>
            </Stack>
            <IconButton
              onClick={dismiss}
              aria-label={content.dismiss}
              size="small"
              sx={{ flexShrink: 0 }}
            >
              <CloseRounded fontSize="small" />
            </IconButton>
          </Stack>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
                xl: "repeat(4, minmax(0, 1fr))",
              },
              gap: 1,
            }}
          >
            {content.steps.map((step, index) => {
              const StepIcon = step.icon;
              return (
                <Button
                  key={step.href}
                  component={Link}
                  href={step.href}
                  variant="outlined"
                  fullWidth
                  startIcon={<StepIcon sx={{ fontSize: 19 }} />}
                  endIcon={
                    <ArrowForwardRounded
                      sx={{
                        fontSize: 16,
                        transform: locale === "ar" ? "scaleX(-1)" : undefined,
                      }}
                    />
                  }
                  sx={{
                    minHeight: 82,
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 1,
                    px: 1.25,
                    py: 1,
                    textAlign: locale === "ar" ? "right" : "left",
                    borderColor: "divider",
                    color: "text.primary",
                    bgcolor: "background.paper",
                    "& .MuiButton-startIcon": {
                      color: "primary.main",
                      alignSelf: "flex-start",
                      mt: 0.25,
                      margin: 0,
                    },
                    "& .MuiButton-endIcon": {
                      color: "text.disabled",
                      margin: 0,
                    },
                    "&:hover": {
                      color: "primary.main",
                      borderColor: "primary.main",
                      bgcolor: "action.hover",
                      "& .MuiButton-endIcon": { color: "primary.main" },
                    },
                  }}
                >
                  <Stack
                    spacing={0.25}
                    sx={{
                      flex: 1,
                      alignItems: locale === "ar" ? "flex-end" : "flex-start",
                    }}
                  >
                    <Typography
                      variant="body2"
                      sx={{ width: "100%", fontWeight: 800, color: "inherit" }}
                    >
                      {index + 1}. {step.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ width: "100%", fontWeight: 500 }}
                    >
                      {step.description}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ width: "100%", mt: 0.25, color: "primary.main", fontWeight: 800 }}
                    >
                      {step.action}
                    </Typography>
                  </Stack>
                </Button>
              );
            })}
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={0.75}
            sx={{
              alignItems: { xs: "flex-start", sm: "center" },
              color: "text.secondary",
            }}
          >
            <CheckCircleOutlineRounded sx={{ fontSize: 18, color: "success.main" }} />
            <Typography variant="caption">
              <Box component="span" sx={{ fontWeight: 800, color: "text.primary" }}>
                {content.tipTitle}: {" "}
              </Box>
              {content.tip}
            </Typography>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
