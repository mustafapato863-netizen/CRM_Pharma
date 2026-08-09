import type { ReactNode } from "react";
import { Paper, Stack } from "@mui/material";

export function WorkflowActionBar({
  summary,
  actions,
}: {
  summary?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <Paper
      component="footer"
      variant="outlined"
      sx={{
        position: { md: "sticky" },
        bottom: { md: 16 },
        zIndex: 5,
        p: 1.5,
        borderRadius: "var(--ds-radius-lg)",
        boxShadow: "var(--ds-elevation-sticky)",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1.25}
        sx={{
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
        }}
      >
        {summary}
        <Stack direction="row" spacing={1} useFlexGap sx={{ justifyContent: "flex-end", flexWrap: "wrap" }}>
          {actions}
        </Stack>
      </Stack>
    </Paper>
  );
}
