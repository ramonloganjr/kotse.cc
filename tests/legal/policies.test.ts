import assert from "node:assert/strict";
import test from "node:test";
import {
  POLICIES,
  POLICY_LAST_UPDATED,
  POLICY_VERSION,
  type PolicyDocument,
} from "../../lib/legal/policies";

function policyText(policy: PolicyDocument): string {
  return JSON.stringify(policy);
}

test("publishes complete, versioned legal policies without em dashes", () => {
  assert.match(POLICY_VERSION, /^\d+\.\d+\.\d+$/);
  assert.match(POLICY_LAST_UPDATED, /^\d{1,2} [A-Z][a-z]+ \d{4}$/);
  assert.deepEqual(Object.keys(POLICIES), ["terms", "privacy", "disclaimer"]);

  for (const policy of Object.values(POLICIES)) {
    assert.ok(policy.sections.length >= 10, `${policy.title} needs comprehensive coverage.`);
    assert.equal(new Set(policy.sections.map(({ id }) => id)).size, policy.sections.length);
    assert.doesNotMatch(policyText(policy), /\u2014/);
    for (const section of policy.sections) {
      assert.match(section.id, /^[a-z0-9-]+$/);
      assert.ok(section.paragraphs.every((paragraph) => paragraph.length > 40));
    }
  }
});

test("terms clearly limit advice, misuse, warranties, and liability", () => {
  const text = policyText(POLICIES.terms);
  assert.match(text, /informational and educational purposes only/i);
  assert.match(text, /does not provide financial, lending, credit, legal, tax/i);
  assert.match(text, /acceptable use/i);
  assert.match(text, /intellectual property/i);
  assert.match(text, /source code is licensed under the MIT License/i);
  assert.match(text, /Creative Commons Attribution 4\.0 International License/i);
  assert.match(text, /requires appropriate credit, a link to the license/i);
  assert.match(text, /third-party services/i);
  assert.match(text, /as-is and as-available/i);
  assert.match(text, /does not permit to be limited/i);
});

test("privacy accurately discloses current storage and data flows", () => {
  const text = policyText(POLICIES.privacy);
  assert.match(text, /processed in browser memory/i);
  assert.match(text, /up to 12 scenarios/i);
  assert.match(text, /up to 10 recent client error records/i);
  assert.match(text, /does not set analytics or advertising cookies/i);
  assert.match(text, /does not transmit calculation inputs or saved scenarios/i);
  assert.match(text, /does not sell personal data/i);
  assert.match(text, /rights to information, access, correction, deletion/i);
  assert.match(text, /does not access a credit report/i);
  assert.match(text, /cannot promise a specific server-log period/i);
});

test("disclaimer covers every material financing-output limitation", () => {
  const text = policyText(POLICIES.disclaimer);
  assert.match(text, /not personalized recommendations/i);
  assert.match(text, /flat annual interest rate/i);
  assert.match(text, /not necessarily the APR/i);
  assert.match(text, /early-settlement and extra-payment tools/i);
  assert.match(text, /PDF, PNG, JPEG, and print-ready reports/i);
  assert.match(text, /independently verify/i);
  assert.match(text, /consumer rights that cannot lawfully be excluded/i);
});
