"use client";

import { useState, useTransition } from "react";
import {
  Button,
  Chip,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import type { SaaSPlan, SubscriptionStatus } from "@prisma/client";
import { useLocale } from "next-intl";
import { WorkspaceSurface } from "@/shared/ui/workspace-surface";
import { changeTenantPlanAction, updateTenantStatusAction } from "../actions";
import { defaultPricingCatalog } from "../pricing";
import { PricingStudio } from "./pricing-studio";

type TenantRow = {
  id: string;
  displayName: string;
  slug: string;
  industryProfile: string;
  status: string;
  subscription: { plan: SaaSPlan; status: SubscriptionStatus } | null;
  _count: { memberships: number; items: number; warehouses: number };
};

const planOptions: SaaSPlan[] = ["STARTER", "GROWTH", "ADVANCED"];

function planLabel(plan: SaaSPlan, locale: "en" | "ar") {
  const definition = defaultPricingCatalog.plans.find((item) => item.plan === plan);
  return definition ? (locale === "ar" ? definition.nameAr : definition.name) : plan;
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

export function PlatformTenantsWorkspace({ tenants }: { tenants: TenantRow[] }) {
  const locale = useLocale() === "ar" ? "ar" : "en";
  const isArabic = locale === "ar";
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const run = (task: () => Promise<{ success: boolean; error?: string }>) => {
    startTransition(async () => {
      const result = await task();
      setMessage(result.success
        ? (isArabic ? "تم تحديث اشتراك المستأجر." : "Tenant subscription updated.")
        : result.error ?? (isArabic ? "تعذر تحديث المستأجر." : "Unable to update tenant."));
    });
  };

  return (
    <Stack spacing={2.25}>
      <PricingStudio />

      <WorkspaceSurface
        title={isArabic ? "اشتراكات العملاء" : "Tenant subscriptions"}
        description={isArabic ? "راجع الخطط والاستخدام وحالة كل مساحة عمل بأمان." : "Review plan, usage, and status for every workspace safely."}
      >
        <Stack spacing={1.5} sx={{ p: { xs: 1.5, md: 2.25 } }}>
          {message ? <Typography color="primary" role="status">{message}</Typography> : null}
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table size="small" sx={{ minWidth: 920 }}>
              <TableHead>
                <TableRow>
                  <TableCell>{isArabic ? "العميل" : "Tenant"}</TableCell>
                  <TableCell>{isArabic ? "المجال" : "Industry"}</TableCell>
                  <TableCell>{isArabic ? "الخطة" : "Plan"}</TableCell>
                  <TableCell>{isArabic ? "الحالة" : "Status"}</TableCell>
                  <TableCell>{isArabic ? "الاستخدام" : "Usage"}</TableCell>
                  <TableCell align="right" />
                </TableRow>
              </TableHead>
              <TableBody>
                {tenants.map((tenant) => {
                  const plan = tenant.subscription?.plan ?? "STARTER";
                  const status = tenant.subscription?.status ?? "TRIALING";
                  const isHealthy = status === "ACTIVE" || status === "TRIALING";
                  const isSuspended = status === "SUSPENDED";

                  return (
                    <TableRow key={tenant.id} hover>
                      <TableCell>
                        <Typography sx={{ fontWeight: 750 }}>{tenant.displayName}</Typography>
                        <Typography variant="caption" color="text.secondary">{tenant.slug}</Typography>
                      </TableCell>
                      <TableCell>{tenant.industryProfile}</TableCell>
                      <TableCell>
                        <Select
                          size="small"
                          value={plan}
                          disabled={pending}
                          onChange={(event) => run(() => changeTenantPlanAction({ tenantId: tenant.id, plan: event.target.value as SaaSPlan }))}
                          sx={{ minWidth: 132 }}
                        >
                          {planOptions.map((option) => (
                            <MenuItem key={option} value={option}>{planLabel(option, locale)}</MenuItem>
                          ))}
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Chip size="small" label={statusLabel(status, locale)} color={isHealthy ? "success" : "warning"} />
                      </TableCell>
                      <TableCell>
                        {isArabic
                          ? `${tenant._count.memberships} مستخدم • ${tenant._count.items} صنف • ${tenant._count.warehouses} مخزن`
                          : `${tenant._count.memberships} users / ${tenant._count.items} items / ${tenant._count.warehouses} warehouses`}
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          color={isSuspended ? "success" : "warning"}
                          disabled={pending}
                          onClick={() => run(() => updateTenantStatusAction({
                            tenantId: tenant.id,
                            status: isSuspended ? "ACTIVE" : "SUSPENDED",
                            reason: isSuspended ? "Reactivated by platform admin" : "Suspended by platform admin",
                          }))}
                        >
                          {isSuspended ? (isArabic ? "إعادة تفعيل" : "Reactivate") : (isArabic ? "إيقاف" : "Suspend")}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      </WorkspaceSurface>
    </Stack>
  );
}
