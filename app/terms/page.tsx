import type { Metadata } from "next";
import { LegalDocument } from "@/app/terms/LegalDocument";

export const metadata: Metadata = { title: "Terms of Service — Sahmi" };

export default function Page() {
  return <LegalDocument doc="terms" />;
}
