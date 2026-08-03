import type { ReactNode } from "react";
import { Stack } from "@mui/material";
import { AppBreadcrumbs } from "./app-breadcrumbs";
import { ContentContainer } from "./content-container";
import { AmbientPageCanvas } from "@/shared/ui/ambient-page-canvas";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <ContentContainer>
      <AmbientPageCanvas>
        <Stack spacing={2.25}>
          <AppBreadcrumbs />
          {children}
        </Stack>
      </AmbientPageCanvas>
    </ContentContainer>
  );
}
