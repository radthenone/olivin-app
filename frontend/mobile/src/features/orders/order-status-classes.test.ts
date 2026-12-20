import { describe, expect, test } from "bun:test";
import type { OrderStatusEnum } from "@olivin/api/generated/apps/schemas";
import { roles } from "@olivin/tokens";
import { orderStatusClasses } from "./order-status-classes";

const STATUSES: OrderStatusEnum[] = [
  "pending",
  "paid",
  "in_production",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

describe("orderStatusClasses", () => {
  test("maps order stages to the status roles from the design table", () => {
    expect(orderStatusClasses("in_production").container).toBe(
      "bg-status-info-bg",
    );
    expect(orderStatusClasses("shipped").text).toBe("text-status-ship-fg");
    expect(orderStatusClasses("delivered").dot).toBe("bg-status-ok-fg");
    expect(orderStatusClasses("cancelled").text).toBe("text-muted-foreground");
  });

  test("names only roles that exist in @olivin/tokens", () => {
    const knownRoles = new Set(Object.keys(roles.light));

    for (const status of STATUSES) {
      const { container, dot, text } = orderStatusClasses(status);
      for (const className of [container, dot, text]) {
        expect(knownRoles.has(className.replace(/^(bg|text)-/, ""))).toBe(true);
      }
    }
  });
});
