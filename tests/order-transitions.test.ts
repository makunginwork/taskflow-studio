import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { canTransitionOrderStatus } from "../src/lib/order-transitions.ts";

describe("Order Status State-Machine Transitions", () => {
  it("allows valid forward transitions and same-status metadata updates", () => {
    assert.equal(canTransitionOrderStatus("PENDING_DEPOSIT", "IN_PROGRESS"), true);
    assert.equal(canTransitionOrderStatus("IN_PROGRESS", "DELIVERED"), true);
    assert.equal(canTransitionOrderStatus("PENDING_DEPOSIT", "PENDING_DEPOSIT"), true);
    assert.equal(canTransitionOrderStatus("IN_PROGRESS", "IN_PROGRESS"), true);
    assert.equal(canTransitionOrderStatus("DELIVERED", "DELIVERED"), true);
  });

  it("blocks skipping intermediate states (PENDING_DEPOSIT -> DELIVERED)", () => {
    assert.equal(canTransitionOrderStatus("PENDING_DEPOSIT", "DELIVERED"), false);
  });

  it("blocks backward transitions from IN_PROGRESS or DELIVERED", () => {
    assert.equal(canTransitionOrderStatus("IN_PROGRESS", "PENDING_DEPOSIT"), false);
    assert.equal(canTransitionOrderStatus("DELIVERED", "IN_PROGRESS"), false);
    assert.equal(canTransitionOrderStatus("DELIVERED", "PENDING_DEPOSIT"), false);
  });
});
