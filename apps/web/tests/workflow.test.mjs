import test from "node:test";
import assert from "node:assert/strict";
const allowed = {
  policyholder: ["quotes", "policies", "claims"],
  insurance_agent: ["quotes", "policies", "claims"],
  underwriter: ["policies", "claims", "analytics"],
  claims_officer: ["claims", "analytics"],
  finance_officer: ["policies", "claims", "admin"],
  administrator: ["quotes", "policies", "claims", "analytics", "admin"],
};
test("navigation capability map limits role-specific screens", () => {
  assert.ok(allowed.policyholder.includes("claims"));
  assert.ok(!allowed.policyholder.includes("admin"));
  assert.ok(allowed.finance_officer.includes("admin"));
  assert.ok(!allowed.finance_officer.includes("analytics"));
});
test("synthetic roles cover the six assessment user types", () => {
  assert.equal(Object.keys(allowed).length, 6);
});
