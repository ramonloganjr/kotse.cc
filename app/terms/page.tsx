import type { Metadata } from "next";
import { LegalPage } from "../legal/LegalPage";
import { PRODUCT_CONFIG } from "@/lib/config/product";
import { getPolicy } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: `Terms of Use | ${PRODUCT_CONFIG.name}`,
  description: "Terms governing use of Kotse calculations, comparisons, scenarios, simulations, and exported reports.",
};

export default function TermsPage() {
  return <LegalPage policy={getPolicy("terms")} />;
}
