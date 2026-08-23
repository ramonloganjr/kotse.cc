import type { Metadata } from "next";
import { LegalPage } from "../legal/LegalPage";
import { PRODUCT_CONFIG } from "@/lib/config/product";
import { getPolicy } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: `Financial Disclaimer | ${PRODUCT_CONFIG.name}`,
  description: "Important limitations for Kotse financing estimates, projections, affordability tools, simulations, and reports.",
};

export default function DisclaimerPage() {
  return <LegalPage policy={getPolicy("disclaimer")} />;
}
