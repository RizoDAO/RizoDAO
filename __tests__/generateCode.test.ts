import { describe, it, expect } from "vitest";
import { generateDiscountCode } from "@/lib/generateCode";

// Characters that must NOT appear in the suffix (ambiguous chars removed).
const AMBIGUOUS = new Set(["0", "O", "I", "1"]);
const VALID_CHARS = /^RIZO-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

describe("generateDiscountCode", () => {
  it("produces the RIZO- prefix", () => {
    const code = generateDiscountCode();
    expect(code.startsWith("RIZO-")).toBe(true);
  });

  it("matches the expected format RIZO-XXXXXX", () => {
    const code = generateDiscountCode();
    expect(code).toMatch(VALID_CHARS);
  });

  it("suffix is exactly 6 characters", () => {
    const code = generateDiscountCode();
    const suffix = code.slice("RIZO-".length);
    expect(suffix).toHaveLength(6);
  });

  it("contains no ambiguous characters (0, O, I, 1)", () => {
    // Run several times to get statistical confidence.
    for (let i = 0; i < 50; i++) {
      const suffix = generateDiscountCode().slice(5);
      for (const ch of suffix) {
        expect(AMBIGUOUS.has(ch), `ambiguous char "${ch}" in suffix`).toBe(false);
      }
    }
  });

  it("generates unique codes across many calls", () => {
    const codes = new Set(Array.from({ length: 100 }, generateDiscountCode));
    // Collisions are astronomically unlikely with 32^6 ≈ 1 billion possibilities.
    expect(codes.size).toBe(100);
  });

  it("total code length is 11 characters (RIZO- + 6)", () => {
    for (let i = 0; i < 10; i++) {
      expect(generateDiscountCode()).toHaveLength(11);
    }
  });
});
