"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import {
  AssessmentOutlined,
  AdminPanelSettingsOutlined,
  AccountBalanceOutlined,
  AddShoppingCartOutlined,
  ArchiveOutlined,
  BackupOutlined,
  CategoryOutlined,
  CloseRounded,
  DashboardOutlined,
  FactoryOutlined,
  FactCheckOutlined,
  GroupOutlined,
  Inventory2Outlined,
  KeyboardDoubleArrowLeftRounded,
  KeyboardDoubleArrowRightRounded,
  LocalShippingOutlined,
  PaymentsOutlined,
  PsychologyAltOutlined,
  ReceiptLongOutlined,
  SettingsOutlined,
  ShoppingCartOutlined,
  SupervisorAccountOutlined,
  SwapHorizOutlined,
  WarehouseOutlined,
} from "@mui/icons-material";
import {
  Box,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import type { PermissionMap } from "@/lib/permissions";
import { hasPermission, isAdminPermissions } from "@/lib/permissions";
import { useLocale } from "@/shared/hooks/use-locale";
import { componentTokens } from "@/shared/theme/tokens";
import { app } from "@/shared/constants/app";
import { BrandLogo } from "@/shared/ui/brand-logo";

type SidebarItemKey =
  | "dashboard"
  | "products"
  | "catalog"
  | "batches"
  | "parties"
  | "stock"
  | "counts"
  | "operations"
  | "orders"
  | "manufacturing"
  | "movements"
  | "purchases"
  | "sales"
  | "payments"
  | "paymentReconciliation"
  | "returns"
  | "ledger"
  | "expiryAlerts"
  | "reports"
  | "users"
  | "settings"
  | "setup"
  | "backup"
  | "assistantInsights"
  | "subscription"
  | "platformTenants";

type NavigationItem = {
  href: string;
  key: SidebarItemKey;
  permission: string;
  icon: typeof DashboardOutlined;
  module?: string;
};

type NavigationSection = {
  id: "main" | "masterData" | "operations" | "analysis" | "administration";
  items: NavigationItem[];
};

const navigationSections: NavigationSection[] = [
  {
    id: "main",
    items: [
      {
        href: "/dashboard",
        key: "dashboard",
        permission: "dashboard",
        icon: DashboardOutlined,
      },
    ],
  },
  {
    id: "masterData",
    items: [
      {
        href: "/products",
        key: "products",
        permission: "products",
        icon: Inventory2Outlined,
      },
      {
        href: "/catalog",
        key: "catalog",
        permission: "products",
        icon: CategoryOutlined,
        module: "catalog",
      },
      {
        href: "/batches",
        key: "batches",
        permission: "batchView",
        icon: ArchiveOutlined,
      },
      {
        href: "/parties",
        key: "parties",
        permission: "parties",
        icon: GroupOutlined,
      },
    ],
  },
  {
    id: "operations",
    items: [
      {
        href: "/stock",
        key: "stock",
        permission: "stock",
        icon: WarehouseOutlined,
        module: "stock",
      },
      {
        href: "/inventory/counts",
        key: "counts",
        permission: "stock",
        icon: FactCheckOutlined,
        module: "stock",
      },
      {
        href: "/operations",
        key: "operations",
        permission: "stock",
        icon: LocalShippingOutlined,
        module: "operations",
      },
      {
        href: "/orders",
        key: "orders",
        permission: "stock",
        icon: AddShoppingCartOutlined,
      },
      {
        href: "/manufacturing",
        key: "manufacturing",
        permission: "manufacturing",
        icon: FactoryOutlined,
        module: "manufacturing",
      },
      {
        href: "/purchases",
        key: "purchases",
        permission: "stockInView",
        icon: LocalShippingOutlined,
        module: "purchases",
      },
      {
        href: "/sales",
        key: "sales",
        permission: "stockOutView",
        icon: ShoppingCartOutlined,
        module: "sales",
      },
      {
        href: "/payments",
        key: "payments",
        permission: "ledger",
        icon: PaymentsOutlined,
        module: "payments",
      },
      {
        href: "/payments/reconciliation",
        key: "paymentReconciliation",
        permission: "ledger",
        icon: AccountBalanceOutlined,
      },
      {
        href: "/returns",
        key: "returns",
        permission: "ledger",
        icon: SwapHorizOutlined,
        module: "sales",
      },
    ],
  },
  {
    id: "analysis",
    items: [
      {
        href: "/inventory/movements",
        key: "movements",
        permission: "reports",
        icon: ReceiptLongOutlined,
      },
      {
        href: "/ledger",
        key: "ledger",
        permission: "ledger",
        icon: ReceiptLongOutlined,
      },
      {
        href: "/expiry-alerts",
        key: "expiryAlerts",
        permission: "expiryAlerts",
        icon: ArchiveOutlined,
      },
      {
        href: "/reports",
        key: "reports",
        permission: "reports",
        icon: AssessmentOutlined,
      },
    ],
  },
  {
    id: "administration",
    items: [
      {
        href: "/users",
        key: "users",
        permission: "users",
        icon: SupervisorAccountOutlined,
      },
      {
        href: "/settings",
        key: "settings",
        permission: "settings",
        icon: SettingsOutlined,
      },
      {
        href: "/setup",
        key: "setup",
        permission: "setup",
        icon: SettingsOutlined,
      },
      {
        href: "/backup",
        key: "backup",
        permission: "backupExport",
        icon: BackupOutlined,
      },
      {
        href: "/assistant-insights",
        key: "assistantInsights",
        permission: "admin",
        icon: PsychologyAltOutlined,
      },
      {
        href: "/subscription",
        key: "subscription",
        permission: "settings",
        icon: AccountBalanceOutlined,
      },
      {
        href: "/platform/tenants",
        key: "platformTenants",
        permission: "platformAdmin",
        icon: AdminPanelSettingsOutlined,
      },
    ],
  },
];

type SidebarProps = {
  permissions: PermissionMap;
  mobileOpen: boolean;
  onMobileClose: () => void;
  collapsed: boolean;
  onToggle: () => void;
  width: number;
  isPlatformAdmin: boolean;
  enabledModules: string[];
};

function matchesRoute(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({
  permissions,
  mobileOpen,
  onMobileClose,
  collapsed,
  onToggle,
  width,
  isPlatformAdmin,
  enabledModules,
}: SidebarProps) {
  const pathname = usePathname();
  const { locale, messages } = useLocale();
  // The RTL Emotion cache mirrors the Drawer styles. Keep the semantic source
  // anchor stable so LTR renders on the left and RTL renders on the right.
  const anchor = "left" as const;

  const visibleSections = useMemo(
    () =>
      navigationSections
        .map((section) => ({
          ...section,
          items: section.items.filter((item) => {
            const permissionAllowed = item.key === "assistantInsights"
              ? isAdminPermissions(permissions)
              : item.key === "platformTenants"
                ? isPlatformAdmin
                : hasPermission(permissions, item.permission as never);
            const moduleAllowed = !enabledModules.length || !item.module || enabledModules.includes(item.module);
            return permissionAllowed && moduleAllowed;
          }),
        }))
        .filter((section) => section.items.length > 0),
    [enabledModules, isPlatformAdmin, permissions],
  );

  const activeHref = useMemo(
    () =>
      visibleSections
        .flatMap((section) => section.items)
        .filter((item) => matchesRoute(pathname, item.href))
        .sort((left, right) => right.href.length - left.href.length)[0]?.href,
    [pathname, visibleSections],
  );

  const sectionLabels: Record<NavigationSection["id"], string> = {
    main: messages.sidebar.overview,
    masterData: messages.sidebar.inventory,
    operations: locale === "ar" ? "التشغيل" : "Operations",
    analysis: locale === "ar" ? "المتابعة والتحليل" : "Insights",
    administration: messages.sidebar.admin,
  };

  sectionLabels.operations = messages.sidebar.operations;
  sectionLabels.analysis = locale === "ar" ? "المتابعة والتحليل" : "Insights";

  const legacyCollapseLabel = collapsed
    ? locale === "ar"
      ? "توسيع القائمة الجانبية"
      : "Expand sidebar"
    : locale === "ar"
      ? "طي القائمة الجانبية"
      : "Collapse sidebar";
  const collapseLabel =
    locale === "ar"
      ? collapsed
        ? "توسيع القائمة الجانبية"
        : "طي القائمة الجانبية"
      : legacyCollapseLabel;

  const CollapseIcon = collapsed
    ? locale === "ar"
      ? KeyboardDoubleArrowLeftRounded
      : KeyboardDoubleArrowRightRounded
    : locale === "ar"
      ? KeyboardDoubleArrowRightRounded
      : KeyboardDoubleArrowLeftRounded;

  const renderContent = (isCollapsed: boolean, showCollapseControl: boolean) => (
    <Stack
      sx={{
        height: "100%",
        minHeight: 0,
        minWidth: 0,
        width: "100%",
        overflowX: "hidden",
        bgcolor: "background.paper",
        backgroundImage: "var(--ds-gradient-panel)",
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: isCollapsed ? "center" : "space-between",
          minHeight: { xs: 56, md: 64 },
          minWidth: 0,
          width: "100%",
          boxSizing: "border-box",
          overflow: "hidden",
          px: isCollapsed ? 0.75 : 2,
          gap: isCollapsed ? 0.5 : 1,
          borderBottom: "1px solid",
          borderColor: "divider",
          backgroundImage: "var(--ds-gradient-panel)",
        }}
      >
        <Box
          component={Link}
          href="/dashboard"
          onClick={onMobileClose}
          aria-label={app.name}
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: isCollapsed ? "center" : "flex-start",
            flex: isCollapsed ? "0 0 auto" : "1 1 auto",
            minWidth: 0,
            maxWidth: "100%",
            overflow: "hidden",
            color: "text.primary",
            textDecoration: "none",
          }}
        >
          <BrandLogo
            variant={isCollapsed ? "mark" : "lockup"}
            width={isCollapsed ? 30 : 196}
            height={isCollapsed ? 30 : 56}
            alt={app.name}
          />
        </Box>

        {showCollapseControl ? (
          <Tooltip title={collapseLabel} placement={locale === "ar" ? "left" : "right"}>
            <IconButton
              aria-label={collapseLabel}
              onClick={onToggle}
              size="small"
              sx={{
                width: isCollapsed ? 30 : 44,
                height: isCollapsed ? 30 : 44,
                flex: isCollapsed ? "0 0 30px" : "0 0 44px",
                borderRadius: componentTokens.navigation.radius,
                border: "1px solid",
                borderColor: "divider",
                color: "text.secondary",
                bgcolor: "action.hover",
                "&:hover": { bgcolor: "action.selected", color: "primary.main" },
              }}
            >
              <CollapseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : (
          <Tooltip title={messages.common.navigation}>
            <IconButton
              aria-label={messages.common.navigation}
              onClick={onMobileClose}
              size="small"
              sx={{
                display: { lg: "none" },
                width: 44,
                height: 44,
                flex: "0 0 44px",
                borderRadius: componentTokens.navigation.radius,
                border: "1px solid",
                borderColor: "divider",
                "&:hover": { bgcolor: "action.hover" },
              }}
            >
              <CloseRounded fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          px: isCollapsed ? 0.75 : 1.25,
          py: 1.25,
        }}
      >
        {visibleSections.map((section, sectionIndex) => (
          <Box key={section.id}>
            {sectionIndex > 0 ? <Divider sx={{ my: 1.1 }} /> : null}

            <Typography
              variant="caption"
              color="text.secondary"
              sx={{
                display: isCollapsed ? "none" : "block",
                px: 1.25,
                pb: 0.75,
                fontWeight: 800,
                letterSpacing: "0.04em",
              }}
            >
              {sectionLabels[section.id]}
            </Typography>

            <List disablePadding dense>
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = activeHref === item.href;

                const itemButton = (
                  <ListItemButton
                    component={Link}
                    href={item.href}
                    selected={active}
                    onClick={onMobileClose}
                    aria-current={active ? "page" : undefined}
                    sx={(theme) => ({
                      minHeight: 38,
                      mb: 0.25,
                      justifyContent: isCollapsed ? "center" : "flex-start",
                      px: isCollapsed ? 0.75 : 1.25,
                      borderRadius: componentTokens.navigation.radius,
                      color: active ? "primary.dark" : "text.secondary",
                      transition: theme.transitions.create(
                        ["background-color", "color"],
                        { duration: theme.transitions.duration.shorter },
                      ),
                      "& .MuiListItemIcon-root": {
                        minWidth: isCollapsed ? 0 : 34,
                        marginInlineEnd: isCollapsed ? 0 : 0.5,
                        color: "inherit",
                      },
                      "&:hover": {
                        bgcolor: "action.hover",
                        color: "text.primary",
                        "& .MuiListItemIcon-root": { color: "primary.main" },
                      },
                      "&.Mui-selected": {
                        bgcolor: "action.selected",
                        color: "primary.dark",
                        "& .MuiListItemIcon-root": { color: "primary.dark" },
                        "&:hover": { bgcolor: "action.selected" },
                      },
                    })}
                  >
                    <ListItemIcon>
                      <Icon sx={{ fontSize: 18 }} />
                    </ListItemIcon>
                    <ListItemText
                      sx={{ display: isCollapsed ? "none" : "block" }}
                      primary={messages.sidebar[item.key]}
                      slotProps={{
                        primary: {
                          noWrap: true,
                          sx: {
                            fontSize: 13,
                            fontWeight: active ? 750 : 550,
                            lineHeight: 1.2,
                          },
                        },
                      }}
                    />
                  </ListItemButton>
                );

                return (
                  <ListItem key={item.href} disablePadding>
                    {isCollapsed ? (
                      <Tooltip
                        title={messages.sidebar[item.key]}
                        placement={locale === "ar" ? "left" : "right"}
                      >
                        {itemButton}
                      </Tooltip>
                    ) : (
                      itemButton
                    )}
                  </ListItem>
                );
              })}
            </List>
          </Box>
        ))}
      </Box>

      <Box
        sx={{
          px: 2,
          py: 1.25,
          borderTop: "1px solid",
          borderColor: "divider",
          display: isCollapsed ? "none" : "block",
        }}
      >
        <Typography variant="caption" color="text.secondary">
          {messages.common.version}
        </Typography>
      </Box>
    </Stack>
  );

  return (
    <>
      <Drawer
        anchor={anchor}
        variant="permanent"
        open
        sx={{
          display: { xs: "none", lg: "block" },
          "& .MuiDrawer-paper": {
            width,
            boxSizing: "border-box",
            borderRadius: 0,
            borderInlineEnd: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
            backgroundImage: "var(--ds-gradient-panel)",
          },
        }}
      >
        <Box component="nav" aria-label="Primary navigation" sx={{ height: "100%" }}>
          {renderContent(collapsed, true)}
        </Box>
      </Drawer>

      <Drawer
        anchor={anchor}
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { lg: "none" },
          "& .MuiDrawer-paper": {
            width: "min(84vw, 300px)",
            boxSizing: "border-box",
            borderRadius: 0,
            bgcolor: "background.paper",
            backgroundImage: "var(--ds-gradient-panel)",
          },
        }}
      >
        <Box component="nav" aria-label="Primary navigation" sx={{ height: "100%" }}>
          {renderContent(false, false)}
        </Box>
      </Drawer>
    </>
  );
}
