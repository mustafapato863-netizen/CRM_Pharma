import type { ReactNode } from "react";
import { Providers } from "@/shared/providers/Providers";

export default function MaintenanceLayout({ children }: { children: ReactNode }) {
  return <Providers>{children}</Providers>;
}
