import type { ReactNode } from "react";
import { Container } from "@mui/material";

export function ContentContainer({ children }: { children: ReactNode }) {
  return (
    <Container
      maxWidth={false}
      disableGutters
      sx={{
        width: "100%",
        maxWidth: 1680,
        mx: "auto",
        px: { xs: 1.5, sm: 2.5, lg: 3, xl: 4 },
        py: { xs: 1.75, lg: 3 },
      }}
    >
      {children}
    </Container>
  );
}
