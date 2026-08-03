import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import {
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { auth } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { Unauthorized } from "@/components/unauthorized";
import { PageShell } from "@/components/page-shell";
import { AppPageHeader } from "@/shared/ui/app-page-header";
import { WorkspaceSurface } from "@/shared/ui/workspace-surface";
import { createPageMetadata } from "@/shared/config/metadata";
import { getCoreItems } from "@/core/items";
import type { ItemKind, TrackingMode } from "@prisma/client";

const kindLabels: Record<ItemKind, { en: string; ar: string }> = {
  RAW_MATERIAL: { en: "Raw material", ar: "خامة" },
  SEMI_FINISHED_GOOD: { en: "Semi-finished", ar: "منتج نصف مصنع" },
  FINISHED_GOOD: { en: "Finished good", ar: "منتج تام" },
  CONSUMABLE: { en: "Consumable", ar: "مستهلكات" },
  SPARE_PART: { en: "Spare part", ar: "قطعة غيار" },
  SERVICE: { en: "Service", ar: "خدمة" },
  MEDICINE: { en: "Medicine", ar: "دواء" },
};

const trackingLabels: Record<TrackingMode, { en: string; ar: string }> = {
  NONE: { en: "Not tracked", ar: "بدون تتبع" },
  LOT: { en: "Lot", ar: "تشغيلة" },
  SERIAL: { en: "Serial", ar: "رقم مسلسل" },
  EXPIRY: { en: "Expiry", ar: "صلاحية" },
};

export async function generateMetadata(): Promise<Metadata> {
  return createPageMetadata("General Catalog", "Shared catalog for products, materials, and services.", {
    pathname: "/catalog",
  });
}

export default async function CatalogPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!hasPermission(session.user.permissions, "products")) return <Unauthorized />;

  const locale = await getLocale();
  const isAr = locale === "ar";
  const items = await getCoreItems();
  const labels = isAr
    ? {
        title: "الكتالوج العام",
        description: "مساحة موحدة للمنتجات والخامات والمنتجات المصنعة والخدمات.",
        code: "الكود",
        name: "الاسم",
        kind: "النوع",
        tracking: "التتبع",
        unit: "الوحدة",
        empty: "لا توجد عناصر في الكتالوج بعد.",
        linked: "مرتبط بالمنتجات الحالية",
      }
    : {
        title: "General Catalog",
        description: "One shared catalog for products, materials, manufactured goods, and services.",
        code: "Code",
        name: "Name",
        kind: "Kind",
        tracking: "Tracking",
        unit: "Unit",
        empty: "No catalog items yet.",
        linked: "Linked to legacy product",
      };

  return (
    <PageShell>
      <Stack spacing={2.25}>
        <AppPageHeader title={labels.title} description={labels.description} />
        <WorkspaceSurface>
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table size="small" aria-label={labels.title}>
              <TableHead>
                <TableRow>
                  <TableCell>{labels.code}</TableCell>
                  <TableCell>{labels.name}</TableCell>
                  <TableCell>{labels.kind}</TableCell>
                  <TableCell>{labels.tracking}</TableCell>
                  <TableCell>{labels.unit}</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.id} hover>
                    <TableCell sx={{ fontWeight: 800 }}>{item.code}</TableCell>
                    <TableCell>
                      <Stack spacing={0.35}>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>{item.name}</Typography>
                        {item.legacyProductId ? (
                          <Typography variant="caption" color="text.secondary">{labels.linked}</Typography>
                        ) : null}
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip size="small" label={kindLabels[item.kind][isAr ? "ar" : "en"]} />
                    </TableCell>
                    <TableCell>{trackingLabels[item.trackingMode][isAr ? "ar" : "en"]}</TableCell>
                    <TableCell>{item.unit ?? "-"}</TableCell>
                  </TableRow>
                ))}
                {!items.length ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6 }}>{labels.empty}</TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </TableContainer>
        </WorkspaceSurface>
      </Stack>
    </PageShell>
  );
}
