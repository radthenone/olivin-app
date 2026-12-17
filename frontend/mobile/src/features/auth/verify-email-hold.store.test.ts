import { beforeEach, describe, expect, test } from "bun:test";
import { useVerifyEmailHoldStore } from "./verify-email-hold.store";

describe("useVerifyEmailHoldStore", () => {
  beforeEach(() => {
    useVerifyEmailHoldStore.setState({ isHeld: false });
  });

  test("starts released", () => {
    expect(useVerifyEmailHoldStore.getState().isHeld).toBe(false);
  });

  test("hold and release toggle the flag", () => {
    useVerifyEmailHoldStore.getState().hold();
    expect(useVerifyEmailHoldStore.getState().isHeld).toBe(true);

    useVerifyEmailHoldStore.getState().release();
    expect(useVerifyEmailHoldStore.getState().isHeld).toBe(false);
  });
});
