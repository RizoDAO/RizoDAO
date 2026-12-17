import { describe, it, expect } from "vitest";
import {
  createCitaSchema,
  parseAppointmentDate,
  overlapWindow,
  SLOT_MINUTES,
  ACTIVE_STATUSES,
} from "@/lib/citas";

// ── constants ────────────────────────────────────────────────────────

describe("citas constants", () => {
  it("SLOT_MINUTES is 60", () => {
    expect(SLOT_MINUTES).toBe(60);
  });

  it("ACTIVE_STATUSES contains pending and confirmed", () => {
    expect(ACTIVE_STATUSES).toContain("pending");
    expect(ACTIVE_STATUSES).toContain("confirmed");
  });
});

// ── createCitaSchema ─────────────────────────────────────────────────

describe("createCitaSchema", () => {
  it("accepts minimal valid input", () => {
    const r = createCitaSchema.safeParse({
      stylistId: "stylist-1",
      date: "2025-06-15T10:00:00",
    });
    expect(r.success).toBe(true);
  });

  it("accepts full valid input", () => {
    const r = createCitaSchema.safeParse({
      stylistId: "stylist-1",
      date: "2025-06-15",
      time: "14:30",
      notes: "Corte y tinte",
      tokensUsed: 50,
      usdcAmount: 20.5,
    });
    expect(r.success).toBe(true);
  });

  it("rejects empty stylistId", () => {
    expect(createCitaSchema.safeParse({ stylistId: "", date: "2025-06-15" }).success).toBe(false);
  });

  it("rejects empty date", () => {
    expect(createCitaSchema.safeParse({ stylistId: "s1", date: "" }).success).toBe(false);
  });

  it("rejects time in wrong format", () => {
    const cases = ["2:30", "14:60", "24:00", "9am", ""];
    for (const time of cases) {
      const r = createCitaSchema.safeParse({ stylistId: "s1", date: "2025-06-15", time });
      expect(r.success, `time="${time}" should fail`).toBe(false);
    }
  });

  it("accepts time in HH:mm format", () => {
    for (const time of ["00:00", "09:00", "13:45", "23:59"]) {
      const r = createCitaSchema.safeParse({ stylistId: "s1", date: "2025-06-15", time });
      expect(r.success, `time="${time}" should pass`).toBe(true);
    }
  });

  it("rejects notes over 500 chars", () => {
    const r = createCitaSchema.safeParse({
      stylistId: "s1",
      date: "2025-06-15",
      notes: "a".repeat(501),
    });
    expect(r.success).toBe(false);
  });

  it("rejects negative tokensUsed", () => {
    const r = createCitaSchema.safeParse({ stylistId: "s1", date: "2025-06-15", tokensUsed: -1 });
    expect(r.success).toBe(false);
  });

  it("rejects float tokensUsed", () => {
    const r = createCitaSchema.safeParse({ stylistId: "s1", date: "2025-06-15", tokensUsed: 1.5 });
    expect(r.success).toBe(false);
  });

  it("accepts tokensUsed = 0", () => {
    const r = createCitaSchema.safeParse({ stylistId: "s1", date: "2025-06-15", tokensUsed: 0 });
    expect(r.success).toBe(true);
  });

  it("rejects negative usdcAmount", () => {
    const r = createCitaSchema.safeParse({ stylistId: "s1", date: "2025-06-15", usdcAmount: -5 });
    expect(r.success).toBe(false);
  });
});

// ── parseAppointmentDate ─────────────────────────────────────────────

describe("parseAppointmentDate", () => {
  it("parses a full ISO datetime string", () => {
    const d = parseAppointmentDate("2025-06-15T10:00:00");
    expect(d).toBeInstanceOf(Date);
    expect(Number.isNaN(d!.getTime())).toBe(false);
  });

  it("combines date + time when time is provided", () => {
    const d = parseAppointmentDate("2025-06-15", "14:30");
    expect(d).toBeInstanceOf(Date);
    expect(d!.getHours()).toBe(14);
    expect(d!.getMinutes()).toBe(30);
  });

  it("parses date-only without time (treats as start of day)", () => {
    // Without time, the ISO date string is used as-is; parsing may vary by locale
    // — just confirm it returns a valid Date.
    const d = parseAppointmentDate("2025-06-15");
    expect(d).toBeInstanceOf(Date);
    expect(Number.isNaN(d!.getTime())).toBe(false);
  });

  it("returns null for an invalid date string", () => {
    expect(parseAppointmentDate("not-a-date")).toBeNull();
    expect(parseAppointmentDate("9999-99-99")).toBeNull();
  });

  it("returns null for empty string", () => {
    expect(parseAppointmentDate("")).toBeNull();
  });
});

// ── overlapWindow ────────────────────────────────────────────────────

describe("overlapWindow", () => {
  it("produces a window spanning ±1 slot (60 min) around start", () => {
    const start = new Date("2025-06-15T10:00:00Z");
    const { gt, lt } = overlapWindow(start);

    const slotMs = SLOT_MINUTES * 60_000;
    expect(lt.getTime() - start.getTime()).toBe(slotMs);
    expect(start.getTime() - gt.getTime()).toBe(slotMs);
  });

  it("gt is strictly before start and lt is strictly after", () => {
    const start = new Date("2025-06-15T12:00:00Z");
    const { gt, lt } = overlapWindow(start);
    expect(gt < start).toBe(true);
    expect(lt > start).toBe(true);
  });

  it("window is symmetric", () => {
    const start = new Date("2025-06-15T12:00:00Z");
    const { gt, lt } = overlapWindow(start);
    expect(start.getTime() - gt.getTime()).toBe(lt.getTime() - start.getTime());
  });
});
