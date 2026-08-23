import type { Metadata } from "next";
import { LegalPage } from "../legal/LegalPage";
import { PRODUCT_CONFIG } from "@/lib/config/product";
import { getPolicy } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: `Privacy Policy | ${PRODUCT_CONFIG.name}`,
  description: "How Kotse handles calculation inputs, local scenarios, browser storage, offline data, diagnostics, and hosting information.",
};

export default function PrivacyPage() {
  return <LegalPage policy={getPolicy("privacy")} />;
}
