import type { ReactNode } from "react";
import { Alert, AlertTitle, Typography } from "@mui/material";

export function WorkflowNotice({
  title,
  children,
  severity = "info",
}: {
  title: string;
  children: ReactNode;
  severity?: "info" | "success" | "warning" | "error";
}) {
  return (
    <Alert
      severity={severity}
      variant="outlined"
      sx={{
        alignItems: "flex-start",
        borderRadius: "var(--ds-radius-md)",
        bgcolor: `color-mix(in srgb, var(--mui-palette-${severity}-main) 5%, var(--mui-palette-background-paper))`,
        "& .MuiAlert-icon": { mt: 0.25 },
      }}
    >
      <AlertTitle sx={{ mb: 0.25, fontWeight: 850 }}>{title}</AlertTitle>
      <Typography component="div" variant="body2" color="text.secondary">
        {children}
      </Typography>
    </Alert>
  );
}
