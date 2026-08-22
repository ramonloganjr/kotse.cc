import assert from "node:assert/strict";
import test from "node:test";
import {
  FINANCING_AUDIENCES,
  FINANCING_WORKSPACE_PROFILES,
  createEmptyFinancingWorkspace,
  formatWorkspaceVehicle,
  hasWorkspaceContext,
  parseFinancingWorkspace,
  normalizeFinancingWorkspace,
  sanitizeWorkspaceText,
  updateFinancingWorkspace,
} from "../../lib/application/financing-workspace";

test("keeps the buyer workspace simple and exposes two focused audience profiles", () => {
  const workspace = createEmptyFinancingWorkspace();

  assert.equal(workspace.audience, "buyer");
  assert.equal(FINANCING_WORKSPACE_PROFILES.buyer.professional, false);
  assert.equal(FINANCING_AUDIENCES.length, 2);
  assert.deepEqual(
    FINANCING_AUDIENCES.map((profile) => profile.id),
    ["buyer", "dealership"],
  );
  assert.equal(hasWorkspaceContext(workspace), false);
});

test("sanitizes and bounds optional consultation context", () => {
  let workspace = createEmptyFinancingWorkspace("dealership");
  workspace = updateFinancingWorkspace(
    workspace,
    "customerReference",
    "  CUST-01\n<script>alert(1)</script>  ",
  );
  workspace = updateFinancingWorkspace(workspace, "vehicleYear", "20A26 extra");
  workspace = updateFinancingWorkspace(workspace, "vehicleMake", "A".repeat(70));

  // Typing keeps the spacing the user entered; control and markup characters never survive.
  assert.equal(workspace.customerReference, "  CUST-01 scriptalert(1)/script  ");
  assert.equal(workspace.vehicleYear, "2026");
  assert.equal(workspace.vehicleMake.length, 48);
  assert.equal(hasWorkspaceContext(workspace), true);
  assert.equal(sanitizeWorkspaceText("A\u0000B\u007fC", 10), "ABC");

  // Whitespace is tidied on commit, not on every keystroke.
  assert.equal(
    normalizeFinancingWorkspace(workspace).customerReference,
    "CUST-01 scriptalert(1)/script",
  );
});

test("multi-word context values survive keystroke-by-keystroke entry", () => {
  // Regression guard: collapsing whitespace inside the change handler of a controlled input
  // deletes each space as it is typed, making "Land Rover" impossible to enter.
  let workspace = createEmptyFinancingWorkspace("dealership");
  for (const character of "Land Rover Defender") {
    workspace = updateFinancingWorkspace(
      workspace,
      "vehicleModel",
      workspace.vehicleModel + character,
    );
  }
  assert.equal(workspace.vehicleModel, "Land Rover Defender");

  let organization = createEmptyFinancingWorkspace("dealership");
  for (const character of "Al Futtaim Motors") {
    organization = updateFinancingWorkspace(
      organization,
      "organizationName",
      organization.organizationName + character,
    );
  }
  assert.equal(organization.organizationName, "Al Futtaim Motors");
});

test("parses persisted workspace data defensively and formats vehicle identity", () => {
  const parsed = parseFinancingWorkspace({
    ...createEmptyFinancingWorkspace("dealership"),
    vehicleYear: "2026",
    vehicleMake: "Kotse Motors",
    vehicleModel: "Atlas",
    vehicleTrim: "Premium",
  });

  assert.ok(parsed);
  assert.equal(formatWorkspaceVehicle(parsed), "2026 Kotse Motors Atlas Premium");
  assert.equal(
    parseFinancingWorkspace({ ...createEmptyFinancingWorkspace(), audience: "sales-agent" })?.audience,
    "dealership",
  );
  assert.equal(
    parseFinancingWorkspace({ ...createEmptyFinancingWorkspace(), audience: "automotive-company" })?.audience,
    "dealership",
  );
  assert.equal(parseFinancingWorkspace({ audience: "lender" }), null);
  assert.equal(
    parseFinancingWorkspace({
      ...createEmptyFinancingWorkspace(),
      customerReference: "X".repeat(200),
    }),
    null,
  );
});
