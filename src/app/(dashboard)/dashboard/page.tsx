import { cookies } from "next/headers";
import type { Metadata } from "next";
import {
  ArrowForwardRounded,
  CalendarMonthRounded,
  Inventory2Rounded,
  LayersRounded,
  LocalPharmacyRounded,
  PaymentsRounded,
  PointOfSaleRounded,
  PrintOutlined,
  ReceiptLongRounded,
  ReportProblemRounded,
  SwapHorizRounded,
  WarningAmberRounded,
  WarehouseRounded,
} from "@mui/icons-material";
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import { PageShell } from "@/components/page-shell";
import { ErrorState } from "@/components/error-state";
import { getDashboardStats } from "@/features/dashboard/services/dashboard.service";
import { GettingStartedCard } from "@/features/dashboard/components/getting-started-card";
import { translations, type Locale } from "@/shared/config/translations";
import { createPageMetadata } from "@/shared/config/metadata";
import { HeroInsightPanel } from "@/shared/ui/hero-insight-panel";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const locale =
    cookieStore.get("pharmacy-crm:locale")?.value === "ar" ? "ar" : "en";
  const t = translations[locale].dashboard;

  return createPageMetadata(t.title, t.description, { pathname: "/dashboard", locale });
}

function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function movementQuantityLabel(type: string, quantity: string, locale: Locale) {
  const numeric = Number(quantity);
  if (type === "ADJUSTMENT") return formatNumber(numeric, locale);
  return `${type === "STOCK_OUT" || type === "DAMAGED" ? "-" : "+"}${formatNumber(numeric, locale)}`;
}

function movementChipColor(type: string) {
  if (type === "STOCK_OUT" || type === "DAMAGED") return "error" as const;
  if (type === "ADJUSTMENT") return "default" as const;
  return "success" as const;
}

function movementQuantityColor(type: string) {
  if (type === "STOCK_OUT" || type === "DAMAGED") return "error.main";
  if (type === "ADJUSTMENT") return "text.secondary";
  return "success.main";
}

function MetricSparkline({ toneVar, featured = false }: { toneVar: string; featured?: boolean }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 128 30"
      aria-hidden="true"
      sx={{
        display: "block",
        width: { xs: 92, md: 116 },
        height: 28,
        overflow: "visible",
        opacity: featured ? 0.72 : 0.9,
      }}
    >
      <path
        d="M1 24 C13 22 16 11 28 15 S42 26 53 18 S68 8 79 16 S94 25 105 14 S116 7 127 11"
        fill="none"
        stroke={featured ? "rgba(255,255,255,0.86)" : `var(${toneVar})`}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </Box>
  );
}

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const locale =
    cookieStore.get("pharmacy-crm:locale")?.value === "ar" ? "ar" : "en";
  const t = translations[locale].dashboard;
  const quickActionsTitle = locale === "ar" ? "إجراءات سريعة" : "Quick actions";
  const quickActionsHint =
    locale === "ar"
      ? "استخدم الاختصارات دي لتنفيذ المهام اليومية بسرعة."
      : "Use these shortcuts to complete common daily tasks faster.";

  let stats;
  try {
    stats = await getDashboardStats();
  } catch {
    return (
      <PageShell>
        <ErrorState title={t.loadError} description={t.loadErrorHint} />
      </PageShell>
    );
  }

  const metrics = [
    {
      label: t.totalProducts,
      value: stats.totalProducts,
      description: t.activeProducts,
      icon: Inventory2Rounded,
      tone: "primary.main",
      toneVar: "--mui-palette-primary-main",
    },
    {
      label: t.totalBatches,
      value: stats.totalBatches,
      description: t.allProducts,
      icon: LayersRounded,
      tone: "secondary.main",
      toneVar: "--mui-palette-secondary-main",
    },
    {
      label: t.expiringSoonTitle,
      value: stats.expiringSoonCount,
      description: t.expiringSoonDescription,
      icon: WarningAmberRounded,
      tone: "warning.main",
      toneVar: "--mui-palette-warning-main",
    },
    {
      label: t.lowStock,
      value: stats.lowStockCount,
      description: t.belowMinimum,
      icon: WarehouseRounded,
      tone: "error.main",
      toneVar: "--mui-palette-error-main",
    },
  ] as const;

  const actions = [
    [t.recordSale, "/sales", PointOfSaleRounded],
    [t.customerReceipt, "/payments", PaymentsRounded],
    [t.addBatch, "/batches", LocalPharmacyRounded],
    [t.salesReturn, "/returns", SwapHorizRounded],
    [t.expiryReview, "/expiry-alerts", ReportProblemRounded],
    [t.printReport, "/reports", PrintOutlined],
  ] as const;

  const actionArrow = (
    <ArrowForwardRounded
      sx={{
        fontSize: 16,
        transform: locale === "ar" ? "scaleX(-1)" : undefined,
      }}
    />
  );

  const actionLinkSx = {
    minWidth: "auto",
    px: 0.5,
    gap: 0.75,
    fontWeight: 800,
    "& .MuiButton-endIcon": {
      margin: 0,
    },
  } as const;

  return (
    <PageShell>
      <Box
        sx={{
          position: "relative",
          isolation: "isolate",
          width: "100%",
          maxWidth: 1440,
          mx: "auto",
          transform: { md: locale === "ar" ? "translateX(8px)" : "none" },
          pt: {
            xs: 0,
            md: 2,
            "@media (min-width: 1400px)": { pt: 0 },
          },
          "&::before": {
            content: '\"\"',
            position: "absolute",
            zIndex: -1,
            pointerEvents: "none",
            width: { xs: 320, md: 540 },
            height: { xs: 240, md: 380 },
            top: { xs: -80, md: -170 },
            insetInlineEnd: { xs: -170, md: -220 },
            borderRadius: "50%",
            background:
              "radial-gradient(circle, color-mix(in srgb, var(--mui-palette-primary-main) 16%, transparent) 0%, transparent 70%)",
          },
          "&::after": {
            content: '\"\"',
            position: "absolute",
            zIndex: -1,
            pointerEvents: "none",
            width: { xs: 260, md: 420 },
            height: { xs: 180, md: 300 },
            bottom: { xs: 120, md: 30 },
            insetInlineStart: { xs: -160, md: -220 },
            borderRadius: "50%",
            background:
              "radial-gradient(circle, color-mix(in srgb, var(--mui-palette-secondary-main) 10%, transparent) 0%, transparent 70%)",
          },
        }}
      >
        <Stack spacing={{ xs: 2, md: 2.75 }}>
          <HeroInsightPanel
            eyebrow={locale === "ar" ? "نظرة تشغيلية حديثة" : "Modern operations overview"}
            title={t.title}
            description={t.description}
            direction={locale === "ar" ? "rtl" : "ltr"}
          >
            <Chip
              icon={<CalendarMonthRounded fontSize="small" />}
              label={`${t.lastUpdated}: ${formatDate(stats.lastUpdatedAt, locale)}`}
              sx={{
                height: 34,
                fontWeight: 750,
                color: "#FFFFFF",
                borderColor: "rgba(255,255,255,0.38)",
                backgroundColor: "rgba(255,255,255,0.12)",
                "& .MuiChip-icon": { color: "inherit" },
              }}
            />
          </HeroInsightPanel>

          {stats.totalProducts === 0 && stats.totalBatches === 0 ? (
            <GettingStartedCard locale={locale} />
          ) : null}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2, minmax(0, 1fr))",
                lg: "1.35fr repeat(3, minmax(0, 1fr))",
              },
              gap: { xs: 1.5, md: 2 },
            }}
          >
            {metrics.map((metric, metricIndex) => {
              const MetricIcon = metric.icon;
              return (
                <Box
                  key={metric.label}
                  sx={{ minWidth: 0 }}
                >
                  <Card
                    variant="glass"
                    sx={{
                      height: "100%",
                      minHeight: 184,
                      borderRadius: 2.5,
                      backgroundImage:
                        metricIndex === 0
                          ? "var(--ds-gradient-hero)"
                          : "var(--ds-gradient-panel)",
                      color: metricIndex === 0 ? "#FFFFFF" : "text.primary",
                      transition:
                        "transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease",
                      "&:hover": {
                        transform: "translateY(-3px)",
                        borderColor: `color-mix(in srgb, var(${metric.toneVar}) 38%, var(--mui-palette-divider))`,
                        boxShadow: `0 18px 36px color-mix(in srgb, var(${metric.toneVar}) 14%, transparent)`,
                      },
                    }}
                  >
                    <CardContent
                      sx={{
                        position: "relative",
                        zIndex: 1,
                        p: { xs: 1.75, md: 2 },
                        "&:last-child": { pb: { xs: 1.75, md: 2 } },
                      }}
                    >
                      <Stack
                        spacing={1.4}
                        sx={{ minHeight: 144, justifyContent: "space-between" }}
                      >
                        <Stack
                          direction="row"
                          spacing={1.25}
                          sx={{
                            alignItems: "flex-start",
                            justifyContent: "space-between",
                          }}
                        >
                          <Box>
                            <Typography
                              variant="caption"
                              color={metricIndex === 0 ? "inherit" : "text.secondary"}
                              sx={{
                                display: "block",
                                fontWeight: 800,
                                letterSpacing: locale === "en" ? "0.04em" : undefined,
                              }}
                            >
                              {metric.label}
                            </Typography>
                            <Typography
                              component="h2"
                              variant="h4"
                              sx={{
                                mt: 0.7,
                                fontWeight: 800,
                                lineHeight: 1.05,
                                letterSpacing: "-0.04em",
                                fontSize: { xs: "1.8rem", md: "2rem" },
                              }}
                            >
                              {formatNumber(metric.value, locale)}
                            </Typography>
                          </Box>
                          <Avatar
                            variant="rounded"
                            sx={{
                              width: 42,
                              height: 42,
                              borderRadius: 1.75,
                              color: metricIndex === 0 ? "#FFFFFF" : metric.tone,
                              background:
                                metricIndex === 0
                                  ? "rgba(255,255,255,0.14)"
                                  : `linear-gradient(135deg, color-mix(in srgb, var(${metric.toneVar}) 26%, transparent), color-mix(in srgb, var(${metric.toneVar}) 10%, transparent))`,
                              border: `1px solid color-mix(in srgb, var(${metric.toneVar}) 26%, transparent)`,
                              boxShadow:
                                metricIndex === 0
                                  ? "0 10px 20px rgba(4, 29, 112, 0.24)"
                                  : `0 10px 20px color-mix(in srgb, var(${metric.toneVar}) 16%, transparent)`,
                            }}
                          >
                            <MetricIcon sx={{ fontSize: 21 }} />
                          </Avatar>
                        </Stack>
                        <Stack spacing={0.65}>
                          <Typography
                            variant="body2"
                            color={metricIndex === 0 ? "inherit" : "text.secondary"}
                            sx={{ lineHeight: 1.45, fontSize: { xs: 12, md: 13 } }}
                          >
                            {metric.description}
                          </Typography>
                          <Stack
                            direction="row"
                            sx={{ alignItems: "center", justifyContent: "space-between", gap: 1 }}
                          >
                            <MetricSparkline toneVar={metric.toneVar} featured={metricIndex === 0} />
                            <Button
                              href={metricIndex === 0 ? "/products" : metricIndex === 1 ? "/batches" : metricIndex === 2 ? "/expiry-alerts" : "/products"}
                              size="small"
                              variant="text"
                              endIcon={actionArrow}
                              sx={{
                                minWidth: "auto",
                                px: 0,
                                fontSize: 11,
                                fontWeight: 800,
                                color: metricIndex === 0 ? "inherit" : metric.tone,
                                "& .MuiButton-endIcon": { margin: 0 },
                              }}
                            >
                              {t.viewAll}
                            </Button>
                          </Stack>
                        </Stack>
                      </Stack>
                    </CardContent>
                  </Card>
                </Box>
              );
            })}

          </Box>

          <Grid
            container
            spacing={{ xs: 1.5, md: 2 }}
            sx={{ alignItems: "stretch" }}
          >

            <Grid size={{ xs: 12, lg: 6 }}>
              <Card variant="glass" sx={{ height: "100%", minHeight: { xs: 216, md: 230 } }}>
                <CardContent
                  sx={{
                    position: "relative",
                    zIndex: 1,
                    p: { xs: 2, md: 2.5 },
                    "&:last-child": { pb: { xs: 2, md: 2.5 } },
                  }}
                >
                  <Stack spacing={1.5}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1}
                      sx={{
                        alignItems: { xs: "flex-start", sm: "center" },
                        justifyContent: "space-between",
                      }}
                    >
                      <Stack spacing={0.4}>
                        <Typography
                          component="h2"
                          variant="subtitle1"
                          sx={{ fontWeight: 800 }}
                        >
                          {t.expiringSoonTitle}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {t.expiringSoonDescription}
                        </Typography>
                      </Stack>
                      <Button
                        href="/expiry-alerts"
                        size="small"
                        variant="text"
                        endIcon={actionArrow}
                        sx={actionLinkSx}
                      >
                        {t.viewAll}
                      </Button>
                    </Stack>

                    {stats.expiringSoonItems.length > 0 ? (
                      <Stack spacing={0.875}>
                        {stats.expiringSoonItems.map((item) => (
                          <Box
                            key={item.id}
                            sx={{
                              display: "flex",
                              flexDirection: { xs: "column", sm: "row" },
                              alignItems: { xs: "flex-start", sm: "center" },
                              justifyContent: "space-between",
                              gap: 1,
                              px: 1.25,
                              py: 1,
                              borderRadius: 1.5,
                              border: "1px solid",
                              borderColor: "divider",
                              bgcolor: "background.paper",
                              boxShadow:
                                "inset 0 1px 0 color-mix(in srgb, var(--mui-palette-warning-main) 7%, transparent)",
                              "&:hover": {
                                borderColor: "warning.main",
                                bgcolor: "action.hover",
                              },
                            }}
                          >
                            <Stack spacing={0.2} sx={{ minWidth: 0 }}>
                              <Typography
                                variant="body2"
                                noWrap
                                sx={{ fontWeight: 800 }}
                              >
                                {item.productCode} · {item.productName}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {item.batchNumber}
                              </Typography>
                            </Stack>
                            <Stack
                              direction={{ xs: "row", sm: "column" }}
                              spacing={{ xs: 0.875, sm: 0.2 }}
                              sx={{
                                alignItems: { xs: "center", sm: "flex-end" },
                                flexShrink: 0,
                              }}
                            >
                              <Chip
                                label={`${item.daysLeft} ${t.daysUnit}`}
                                color="warning"
                                variant="outlined"
                              />
                              <Typography
                                variant="caption"
                                color="text.secondary"
                              >
                                {formatDate(item.expiryDate, locale)}
                              </Typography>
                            </Stack>
                          </Box>
                        ))}
                      </Stack>
                    ) : (
                      <Box
                        sx={{
                          minHeight: 112,
                          display: "grid",
                          placeItems: "center",
                          border: "1px dashed",
                          borderColor: "divider",
                          borderRadius: 1.75,
                          bgcolor: "background.paper",
                        }}
                      >
                        <Stack spacing={0.75} sx={{ alignItems: "center", textAlign: "center" }}>
                          <ReportProblemRounded sx={{ color: "text.disabled", fontSize: 28 }} />
                          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                            {t.noExpiringSoon}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.expiringSoonDescription}
                          </Typography>
                        </Stack>
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Card variant="glass" sx={{ height: "100%", minHeight: { xs: 216, md: 230 } }}>
                <CardContent
                  sx={{
                    position: "relative",
                    zIndex: 1,
                    p: { xs: 2, md: 2.5 },
                    "&:last-child": { pb: { xs: 2, md: 2.5 } },
                  }}
                >
                  <Stack spacing={1.5}>
                    <Stack spacing={0.4}>
                      <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 800 }}>
                        {quickActionsTitle}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {quickActionsHint}
                      </Typography>
                    </Stack>
                    <Grid container spacing={1}>
                      {actions.map(([label, href, ActionIcon]) => (
                        <Grid key={href} size={{ xs: 12, sm: 4 }}>
                          <Button
                            href={href}
                            fullWidth
                            variant="outlined"
                            startIcon={<ActionIcon sx={{ fontSize: 17 }} />}
                            sx={{
                              minHeight: 42,
                              justifyContent: "flex-start",
                              gap: 1,
                              px: 1.25,
                              borderRadius: 1.5,
                              color: "text.primary",
                              borderColor: "divider",
                              bgcolor: "background.paper",
                              boxShadow:
                                "inset 0 1px 0 color-mix(in srgb, var(--mui-palette-primary-main) 7%, transparent)",
                              "& .MuiButton-startIcon": {
                                color: "primary.main",
                                margin: 0,
                              },
                              "&:hover": {
                                color: "primary.main",
                                bgcolor: "action.hover",
                                borderColor: "primary.main",
                                boxShadow:
                                  "0 8px 18px color-mix(in srgb, var(--mui-palette-primary-main) 10%, transparent)",
                              },
                            }}
                          >
                            {label}
                          </Button>
                        </Grid>
                      ))}
                    </Grid>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>

            <Grid size={{ xs: 12 }} sx={{ mt: { md: 1 } }}>
              <Card
                variant="outlined"
                sx={{
                  borderRadius: 2.25,
                  bgcolor: "background.paper",
                  overflow: "hidden",
                  boxShadow:
                    "0 12px 30px color-mix(in srgb, var(--mui-palette-text-primary) 4%, transparent)",
                }}
              >
                <CardContent
                  sx={{
                    p: { xs: 2, md: 2.5 },
                    "&:last-child": { pb: { xs: 2, md: 3 } },
                  }}
                >
                  <Stack spacing={1.5}>
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      spacing={1}
                      sx={{
                        alignItems: { xs: "flex-start", sm: "center" },
                        justifyContent: "space-between",
                      }}
                    >
                      <Stack spacing={0.4}>
                        <Typography
                          component="h2"
                          variant="subtitle1"
                          sx={{ fontWeight: 800 }}
                        >
                          {t.recentMovements}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {t.recentMovementsDescription}
                        </Typography>
                      </Stack>
                      <Button
                        href="/inventory/movements"
                        size="small"
                        variant="text"
                        endIcon={actionArrow}
                        sx={actionLinkSx}
                      >
                        {t.viewAllMovements}
                      </Button>
                    </Stack>

                    {stats.recentMovements.length > 0 ? (
                      <>
                      <TableContainer
                        sx={{
                          display: { xs: "none", sm: "block" },
                          border: "1px solid",
                          borderColor: "divider",
                          borderRadius: 1.75,
                          overflowX: "auto",
                        }}
                      >
                        <Table
                          size="small"
                          aria-label={t.recentMovements}
                          sx={{
                            minWidth: 900,
                            whiteSpace: "nowrap",
                            "& .MuiTableCell-root": { py: 0.55, px: 1.25 },
                          }}
                        >
                          <TableHead>
                            <TableRow>
                              <TableCell>{t.movementType}</TableCell>
                              <TableCell>{t.movementReference}</TableCell>
                              <TableCell>{t.movementParty}</TableCell>
                              <TableCell>
                                {translations[locale].movements.product}
                              </TableCell>
                              <TableCell sx={{ textAlign: "end" }}>
                                {t.movementQuantity}
                              </TableCell>
                              <TableCell>{t.movementDate}</TableCell>
                              <TableCell>{t.movementUser}</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {stats.recentMovements.map((movement) => (
                              <TableRow key={movement.id} hover>
                                <TableCell>
                                  <Chip
                                    label={
                                      (
                                        t.movementTypes as Record<
                                          string,
                                          string
                                        >
                                      )[movement.type] ?? movement.type
                                    }
                                    color={movementChipColor(movement.type)}
                                    variant="outlined"
                                  />
                                </TableCell>
                                <TableCell>
                                  <Stack spacing={0.2}>
                                    <Typography
                                      variant="body2"
                                      sx={{ fontWeight: 800 }}
                                    >
                                      {movement.reference}
                                    </Typography>
                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                    >
                                      {movement.productCode} ·{" "}
                                      {movement.productName}
                                    </Typography>
                                  </Stack>
                                </TableCell>
                                <TableCell>{movement.partyName}</TableCell>
                                <TableCell>{movement.productCode}</TableCell>
                                <TableCell
                                  sx={{
                                    textAlign: "end",
                                    color: movementQuantityColor(movement.type),
                                    fontWeight: 800,
                                  }}
                                >
                                  {movementQuantityLabel(
                                    movement.type,
                                    movement.quantity,
                                    locale,
                                  )}
                                </TableCell>
                                <TableCell>
                                  {formatDate(movement.movementAt, locale)}
                                </TableCell>
                                <TableCell>{movement.userName}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    <Stack
                      component="section"
                      aria-label={t.recentMovements}
                      spacing={1}
                      sx={{ display: { xs: "flex", sm: "none" } }}
                    >
                      {stats.recentMovements.map((movement) => (
                        <Box
                          key={movement.id}
                          sx={{
                            p: 1.5,
                            border: "1px solid",
                            borderColor: "divider",
                            borderRadius: 1.75,
                            bgcolor: "background.default",
                          }}
                        >
                          <Stack
                            direction="row"
                            spacing={1.25}
                            sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
                          >
                            <Stack spacing={0.4} sx={{ minWidth: 0 }}>
                              <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{ alignItems: "center", minWidth: 0 }}
                              >
                                <Chip
                                  label={
                                    (
                                      t.movementTypes as Record<string, string>
                                    )[movement.type] ?? movement.type
                                  }
                                  color={movementChipColor(movement.type)}
                                  variant="outlined"
                                  sx={{ flexShrink: 0 }}
                                />
                                <Typography
                                  variant="body2"
                                  noWrap
                                  sx={{ minWidth: 0, fontWeight: 800 }}
                                >
                                  {movement.reference}
                                </Typography>
                              </Stack>
                              <Typography
                                variant="body2"
                                sx={{ fontWeight: 700, overflowWrap: "anywhere" }}
                              >
                                {movement.productName}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {movement.productCode} · {movement.partyName}
                              </Typography>
                            </Stack>
                            <Stack
                              spacing={0.25}
                              sx={{ alignItems: "flex-end", flexShrink: 0 }}
                            >
                              <Typography
                                variant="body2"
                                sx={{
                                  color: movementQuantityColor(movement.type),
                                  fontWeight: 800,
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {movementQuantityLabel(
                                  movement.type,
                                  movement.quantity,
                                  locale,
                                )}
                              </Typography>
                              <Typography
                                variant="caption"
                                color="text.secondary"
                                sx={{ whiteSpace: "nowrap" }}
                              >
                                {formatDate(movement.movementAt, locale)}
                              </Typography>
                            </Stack>
                          </Stack>
                        </Box>
                      ))}
                    </Stack>
                      </>
                    ) : (
                      <Box
                        sx={{
                          minHeight: 210,
                          display: "grid",
                          placeItems: "center",
                          border: "1px dashed",
                          borderColor: "divider",
                          borderRadius: 1.75,
                          bgcolor: "background.default",
                          px: 2,
                        }}
                      >
                        <Stack
                          spacing={1}
                          sx={{
                            alignItems: "center",
                            textAlign: "center",
                          }}
                        >
                          <Avatar
                            variant="rounded"
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: 1.5,
                              bgcolor: "action.hover",
                              color: "text.secondary",
                            }}
                          >
                            <ReceiptLongRounded fontSize="small" />
                          </Avatar>
                          <Typography
                            component="h2"
                            variant="subtitle2"
                            sx={{ fontWeight: 800 }}
                          >
                            {t.recentMovements}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {t.recentMovementsDescription}
                          </Typography>
                        </Stack>
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Stack>
      </Box>
    </PageShell>
  );
}
