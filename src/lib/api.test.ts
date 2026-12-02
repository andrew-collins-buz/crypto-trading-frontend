import { describe, expect, it } from "vitest";
import { formatWei, shorten } from "./api";

describe("format helpers", () => {
  it("shortens addresses", () => {
    expect(shorten("0x1234567890abcdef1234567890abcdef12345678")).toBe(
      "0x1234…5678"
    );
  });

  it("formats wei as eth", () => {
    expect(formatWei("1000000000000000000")).toBe("1.0000 ETH");
  });
});
