import test from "node:test";
import assert from "node:assert/strict";
import { assertTransition, canTransition } from "./claims";
test("claim workflow supports submission, review, appeal, and settlement transitions", () => {
  assert.equal(assertTransition("submitted", "review"), "under_review");
  assert.equal(assertTransition("under_review", "approve"), "approved");
  assert.equal(assertTransition("rejected", "appeal"), "appealed");
  assert.equal(assertTransition("appealed", "review"), "under_review");
  assert.equal(assertTransition("approved", "settle"), "settled");
});
test("claim workflow rejects duplicate settlement and invalid approval", () => {
  assert.equal(canTransition("settled", "settle"), false);
  assert.throws(
    () => assertTransition("submitted", "approve"),
    /Cannot approve/,
  );
});
