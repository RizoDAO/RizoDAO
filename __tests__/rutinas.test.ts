import { describe, it, expect } from "vitest";
import { getRutinaByCurlPattern, getAllRutinas } from "@/lib/rutinas";
import type { CurlPattern } from "@/lib/rutinas";
import { readFileSync } from "fs";
import { join } from "path";

// Derive product slugs the same way scripts/cart.test.cjs does, so this
// test stays aligned with the seeded catalog.
function getSeedSlugs(): Set<string> {
  const seed = readFileSync(join(__dirname, "../prisma/seed.ts"), "utf8");
  return new Set(
    [...seed.matchAll(/name: "([^"]+)"/g)].map(([, name]) =>
      name.toLowerCase().replace(/\s+/g, "-").slice(0, 25)
    )
  );
}

const ALL_PATTERNS: CurlPattern[] = ["2A", "2B", "3A", "3B", "4A", "4B", "4C"];

// ── getAllRutinas ─────────────────────────────────────────────────────

describe("getAllRutinas", () => {
  it("returns one routine for every curl pattern", () => {
    const routines = getAllRutinas();
    expect(routines).toHaveLength(ALL_PATTERNS.length);
  });

  it("covers all 7 curl patterns", () => {
    const patterns = new Set(getAllRutinas().map((r) => r.curlPattern));
    for (const p of ALL_PATTERNS) {
      expect(patterns.has(p), `missing pattern ${p}`).toBe(true);
    }
  });

  it("every routine has a non-empty id", () => {
    for (const r of getAllRutinas()) {
      expect(r.id.length).toBeGreaterThan(0);
    }
  });

  it("every routine has a non-empty name and description", () => {
    for (const r of getAllRutinas()) {
      expect(r.name.length, `${r.id} name`).toBeGreaterThan(0);
      expect(r.description.length, `${r.id} description`).toBeGreaterThan(0);
    }
  });

  it("every routine has at least 2 steps", () => {
    for (const r of getAllRutinas()) {
      expect(r.steps.length, `${r.id} steps`).toBeGreaterThanOrEqual(2);
    }
  });

  it("every routine references at least 2 product slugs", () => {
    for (const r of getAllRutinas()) {
      expect(r.productSlugs.length, `${r.id} productSlugs`).toBeGreaterThanOrEqual(2);
    }
  });

  it("every product slug is present in the seeded catalog", () => {
    const ids = getSeedSlugs();
    for (const routine of getAllRutinas()) {
      for (const slug of routine.productSlugs) {
        expect(ids.has(slug), `${routine.id}: slug "${slug}" not in seed`).toBe(true);
      }
    }
  });
});

// ── getRutinaByCurlPattern ────────────────────────────────────────────

describe("getRutinaByCurlPattern", () => {
  it("returns the correct routine for each pattern", () => {
    for (const pattern of ALL_PATTERNS) {
      const routine = getRutinaByCurlPattern(pattern);
      expect(routine, `no routine for ${pattern}`).toBeDefined();
      expect(routine!.curlPattern).toBe(pattern);
    }
  });

  it("returns undefined for an unknown pattern", () => {
    // Cast to bypass TypeScript – we want to test runtime behaviour.
    const result = getRutinaByCurlPattern("5X" as CurlPattern);
    expect(result).toBeUndefined();
  });

  it("4C routine uses dense products (LOC technique)", () => {
    const routine = getRutinaByCurlPattern("4C");
    expect(routine).toBeDefined();
    // 4C should reference at least 2 slugs for the LOC approach
    expect(routine!.productSlugs.length).toBeGreaterThanOrEqual(2);
  });
});
