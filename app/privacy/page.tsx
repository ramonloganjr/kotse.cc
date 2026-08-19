import type { Metadata } from "next";
import { LegalPage } from "../legal/LegalPage";
import { getPolicy } from "@/lib/legal/policies";

export const metadata: Metadata = {
  title: "Privacy Policy | Kotse Car Loan Calculator",
  description: "How Kotse handles calculation inputs, local scenarios, browser storage, offline data, diagnostics, and hosting information.",
};

export default function PrivacyPage() {
  return <LegalPage policy={getPolicy("privacy")} />;
}
