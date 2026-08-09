"use client";

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Checkbox,
  Chip,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { ExpandMoreRounded, HubOutlined, SecurityOutlined } from "@mui/icons-material";
import type { PermissionMap } from "@/lib/permissions";
import {
  findIndustryRoleTemplate,
  getIndustryRoleTemplates,
  permissionGroups,
  type AccessScopeKey,
  type IndustryProfileKey,
  type SupportedLocale,
} from "@/shared/security/industry-role-templates";

type BranchOption = { id: string; code: string; name: string };

export function IndustryRoleSelector({
  industry,
  locale,
  branches,
  roleTemplateKey,
  dataScope,
  branchId,
  permissions,
  permissionLabels,
  disabled = false,
  onRoleTemplateChange,
  onDataScopeChange,
  onBranchChange,
  onPermissionChange,
}: {
  industry: IndustryProfileKey;
  locale: SupportedLocale;
  branches: BranchOption[];
  roleTemplateKey: string;
  dataScope: AccessScopeKey;
  branchId: string;
  permissions: PermissionMap;
  permissionLabels: Record<string, string>;
  disabled?: boolean;
  onRoleTemplateChange: (input: {
    roleTemplateKey: string;
    dataScope: AccessScopeKey;
    permissions: PermissionMap;
  }) => void;
  onDataScopeChange: (scope: AccessScopeKey) => void;
  onBranchChange: (branchId: string) => void;
  onPermissionChange: (permission: string, checked: boolean) => void;
}) {
  const templates = getIndustryRoleTemplates(industry);
  const selected = findIndustryRoleTemplate(industry, roleTemplateKey) ?? templates[0];
  const isArabic = locale === "ar";
  const grantedCount = Object.values(permissions).filter(Boolean).length;

  return (
    <Stack spacing={2}>
      <Alert severity="info" icon={<HubOutlined />}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
          {isArabic ? "الأدوار مناسبة لنشاط الشركة" : "Roles tailored to this industry"}
        </Typography>
        <Typography variant="body2">
          {isArabic
            ? "اختر دورًا جاهزًا ثم عدّل الصلاحيات المتقدمة فقط عند الحاجة. نطاق البيانات منفصل عن الصلاحيات."
            : "Start with a job preset, then use advanced overrides only when needed. Data scope stays separate from capabilities."}
        </Typography>
      </Alert>

      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, md: 7 }}>
          <TextField
            select
            label={isArabic ? "الدور الوظيفي" : "Job role"}
            value={roleTemplateKey}
            disabled={disabled}
            onChange={(event) => {
              const template = findIndustryRoleTemplate(industry, event.target.value);
              if (!template) return;
              onRoleTemplateChange({
                roleTemplateKey: template.key,
                dataScope: template.defaultScope,
                permissions: { ...template.permissions },
              });
            }}
          >
            {templates.map((template) => (
              <MenuItem key={template.key} value={template.key}>
                <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    {template.label[locale]}
                  </Typography>
                  {template.recommended ? (
                    <Chip
                      size="small"
                      color="primary"
                      variant="outlined"
                      label={isArabic ? "مقترح" : "Recommended"}
                    />
                  ) : null}
                </Stack>
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <TextField
            select
            label={isArabic ? "نطاق البيانات" : "Data scope"}
            value={dataScope}
            disabled={disabled}
            onChange={(event) => onDataScopeChange(event.target.value as AccessScopeKey)}
          >
            <MenuItem value="TENANT">{isArabic ? "كل مساحة العمل" : "Entire tenant"}</MenuItem>
            <MenuItem value="BRANCH">{isArabic ? "فرع محدد" : "Selected branch"}</MenuItem>
          </TextField>
        </Grid>
        {dataScope === "BRANCH" ? (
          <Grid size={12}>
            <TextField
              select
              required
              label={isArabic ? "الفرع" : "Branch"}
              value={branchId}
              disabled={disabled}
              onChange={(event) => onBranchChange(event.target.value)}
              helperText={
                isArabic
                  ? "سيُستخدم هذا الفرع عند تطبيق سياسات RLS على البيانات التشغيلية."
                  : "This branch becomes the RLS scope for branch-owned operational data."
              }
            >
              {branches.map((branch) => (
                <MenuItem key={branch.id} value={branch.id}>
                  {branch.name} ({branch.code})
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        ) : null}
      </Grid>

      <Box
        sx={{
          p: 1.75,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: "var(--ds-radius-md)",
          bgcolor: "action.hover",
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "flex-start" }}>
          <SecurityOutlined color="primary" fontSize="small" />
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
              {selected.label[locale]}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {selected.description[locale]}
            </Typography>
            <Typography variant="caption" color="primary.main" sx={{ display: "block", mt: 0.75, fontWeight: 800 }}>
              {isArabic ? `${grantedCount} صلاحية فعّالة` : `${grantedCount} active capabilities`}
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Accordion variant="outlined" disableGutters sx={{ borderRadius: "var(--ds-radius-md) !important" }}>
        <AccordionSummary expandIcon={<ExpandMoreRounded />}>
          <Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
              {isArabic ? "تخصيص الصلاحيات المتقدمة" : "Advanced capability overrides"}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {isArabic ? "استخدمها للحالات الخاصة فقط." : "Use only for exceptions to the selected role."}
            </Typography>
          </Box>
        </AccordionSummary>
        <AccordionDetails sx={{ pt: 0 }}>
          <Stack spacing={2}>
            {permissionGroups.map((group) => (
              <Box key={group.key}>
                <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 850 }}>
                  {group.label[locale]}
                </Typography>
                <Grid container spacing={0.5} sx={{ mt: 0.5 }}>
                  {group.permissions.map((permission) => (
                    <Grid key={permission} size={{ xs: 12, sm: 6 }}>
                      <FormControlLabel
                        disabled={disabled}
                        control={
                          <Checkbox
                            checked={Boolean(permissions[permission])}
                            onChange={(event) => onPermissionChange(permission, event.target.checked)}
                          />
                        }
                        label={permissionLabels[permission] ?? permission.replace(/([A-Z])/g, " $1")}
                        sx={{
                          m: 0,
                          width: "100%",
                          minHeight: 44,
                          "& .MuiFormControlLabel-label": { fontSize: "0.8rem" },
                        }}
                      />
                    </Grid>
                  ))}
                </Grid>
              </Box>
            ))}
          </Stack>
        </AccordionDetails>
      </Accordion>
    </Stack>
  );
}
