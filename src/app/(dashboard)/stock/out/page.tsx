import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Stock Out | Pharmacy CRM",
  description: "Record outgoing inventory and stock issue operations.",
  alternates: { canonical: "/stock?mode=out" },
  robots: { index: false, follow: false },
};

export default function StockOutPage() {
  redirect("/stock?mode=out");
}
