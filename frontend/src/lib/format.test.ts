import { describe, expect, it } from "vitest";
import { formatDateTime, formatPrice, toLocalInputValue } from "./format";

describe("format helpers", () => {
  it("formats prices in rupees", () => {
    expect(formatPrice(1499)).toBe("₹1,499");
    expect(formatPrice(49.5)).toBe("₹49.50");
  });

  it("formats event dates readably", () => {
    expect(formatDateTime("2027-03-01T19:00:00Z")).toMatch(/2027/);
  });

  it("converts ISO dates into datetime-local input values", () => {
    const value = toLocalInputValue("2027-03-01T19:00:00Z");
    expect(value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(new Date(value).toISOString()).toBe("2027-03-01T19:00:00.000Z");
  });
});
