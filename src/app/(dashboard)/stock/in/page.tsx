import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Stock In | Pharmacy CRM",
  description: "Record incoming inventory and stock receipt operations.",
  alternates: { canonical: "/stock?mode=in" },
  robots: { index: false, follow: false },
};

export default function StockInPage() {
  redirect("/stock?mode=in");
}
