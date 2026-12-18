import { describe, it, expect } from "vitest";
import {
  registroSchema,
  loginSchema,
  privyUserSchema,
  walletSchema,
  createPostSchema,
  productsQuerySchema,
  paginationSchema,
  pagoSchema,
  tokenBalanceSchema,
  canjearSchema,
  earnSchema,
  otorgarSchema,
  discountValidateSchema,
  loyaltyDiscountSchema,
  userMeSchema,
  userUpdateSchema,
  productReviewFormSchema,
  diagnosticoSchema,
  credentialRequestSchema,
  walletChallengeSchema,
  walletVerifySchema,
} from "@/lib/validations";

// ── registroSchema ───────────────────────────────────────────────────

describe("registroSchema", () => {
  it("accepts a valid registration", () => {
    const result = registroSchema.safeParse({
      nombre: "Lucía",
      email: "lucia@example.com",
      password: "secret123",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing nombre", () => {
    const result = registroSchema.safeParse({ nombre: "", email: "a@b.com", password: "123456" });
    expect(result.success).toBe(false);
  });

  it("rejects invalid email", () => {
    const result = registroSchema.safeParse({ nombre: "Ana", email: "not-an-email", password: "123456" });
    expect(result.success).toBe(false);
  });

  it("rejects password shorter than 6 chars", () => {
    const result = registroSchema.safeParse({ nombre: "Ana", email: "a@b.com", password: "123" });
    expect(result.success).toBe(false);
  });
});

// ── loginSchema ──────────────────────────────────────────────────────

describe("loginSchema", () => {
  it("accepts valid credentials", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "pw" }).success).toBe(true);
  });

  it("rejects empty password", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "" }).success).toBe(false);
  });
});

// ── privyUserSchema ──────────────────────────────────────────────────

describe("privyUserSchema", () => {
  it("accepts just an email", () => {
    expect(privyUserSchema.safeParse({ email: "x@y.com" }).success).toBe(true);
  });

  it("accepts email with optional name", () => {
    expect(privyUserSchema.safeParse({ email: "x@y.com", name: "Alice" }).success).toBe(true);
  });
});

// ── walletSchema ─────────────────────────────────────────────────────

describe("walletSchema", () => {
  it("accepts a stellar address without email", () => {
    expect(walletSchema.safeParse({ stellarAddress: "GABCD" }).success).toBe(true);
  });

  it("rejects an empty stellar address", () => {
    expect(walletSchema.safeParse({ stellarAddress: "" }).success).toBe(false);
  });
});

// ── createPostSchema ─────────────────────────────────────────────────

describe("createPostSchema", () => {
  it("accepts valid content", () => {
    expect(createPostSchema.safeParse({ contenido: "Mi rutina de rizos" }).success).toBe(true);
  });

  it("rejects empty content", () => {
    expect(createPostSchema.safeParse({ contenido: "" }).success).toBe(false);
  });

  it("rejects content over 2000 chars", () => {
    expect(createPostSchema.safeParse({ contenido: "a".repeat(2001) }).success).toBe(false);
  });
});

// ── productsQuerySchema ──────────────────────────────────────────────

describe("productsQuerySchema", () => {
  it("accepts an empty query", () => {
    expect(productsQuerySchema.safeParse({}).success).toBe(true);
  });

  it("coerces minPrice and maxPrice", () => {
    const r = productsQuerySchema.safeParse({ minPrice: "10", maxPrice: "50" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.minPrice).toBe(10);
      expect(r.data.maxPrice).toBe(50);
    }
  });

  it("rejects negative minPrice", () => {
    expect(productsQuerySchema.safeParse({ minPrice: "-1" }).success).toBe(false);
  });
});

// ── paginationSchema ─────────────────────────────────────────────────

describe("paginationSchema", () => {
  it("defaults limit to 20", () => {
    const r = paginationSchema.safeParse({});
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.limit).toBe(20);
  });

  it("rejects limit above 50", () => {
    expect(paginationSchema.safeParse({ limit: "51" }).success).toBe(false);
  });
});

// ── pagoSchema ───────────────────────────────────────────────────────

describe("pagoSchema", () => {
  const base = { userEmail: "test@example.com", precioUSDC: 20, tokensGanados: 10 };

  it("accepts items array", () => {
    expect(
      pagoSchema.safeParse({ ...base, items: [{ id: "a", quantity: 2 }, { id: "b", quantity: 1 }] }).success
    ).toBe(true);
  });

  it("accepts legacy productId", () => {
    expect(pagoSchema.safeParse({ ...base, productId: "abc" }).success).toBe(true);
  });

  it("rejects when neither items nor productId provided", () => {
    expect(pagoSchema.safeParse(base).success).toBe(false);
  });

  it("rejects empty items array", () => {
    expect(pagoSchema.safeParse({ ...base, items: [] }).success).toBe(false);
  });

  it.each([0, -1, 1.5, 1000])("rejects quantity %d", (quantity) => {
    expect(pagoSchema.safeParse({ ...base, items: [{ id: "a", quantity }] }).success).toBe(false);
  });

  it("accepts optional discountCode", () => {
    expect(
      pagoSchema.safeParse({ ...base, items: [{ id: "a", quantity: 1 }], discountCode: "RIZO-ABC123" }).success
    ).toBe(true);
  });

  it("defaults paymentAsset to USDC", () => {
    const r = pagoSchema.safeParse({ ...base, items: [{ id: "a", quantity: 1 }] });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.paymentAsset).toBe("USDC");
  });

  it("accepts XLM as paymentAsset", () => {
    const r = pagoSchema.safeParse({ ...base, items: [{ id: "a", quantity: 1 }], paymentAsset: "XLM" });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.paymentAsset).toBe("XLM");
  });
});

// ── tokenBalanceSchema ───────────────────────────────────────────────

describe("tokenBalanceSchema", () => {
  it("accepts valid email", () => {
    expect(tokenBalanceSchema.safeParse({ email: "a@b.com" }).success).toBe(true);
  });

  it("rejects invalid email", () => {
    expect(tokenBalanceSchema.safeParse({ email: "nope" }).success).toBe(false);
  });
});

// ── canjearSchema ────────────────────────────────────────────────────

describe("canjearSchema", () => {
  it("accepts all valid discount types", () => {
    for (const t of ["DESCUENTO_5", "DESCUENTO_10", "DESCUENTO_20"]) {
      expect(canjearSchema.safeParse({ canjeType: t }).success).toBe(true);
    }
  });

  it("rejects unknown discount type", () => {
    expect(canjearSchema.safeParse({ canjeType: "DESCUENTO_50" }).success).toBe(false);
  });
});

// ── earnSchema ───────────────────────────────────────────────────────

describe("earnSchema", () => {
  it("accepts all valid actions", () => {
    for (const a of ["post", "comentario", "resena", "perfil", "navegacion"]) {
      expect(earnSchema.safeParse({ accion: a }).success).toBe(true);
    }
  });

  it("rejects unknown action", () => {
    expect(earnSchema.safeParse({ accion: "compra" }).success).toBe(false);
  });
});

// ── otorgarSchema ────────────────────────────────────────────────────

describe("otorgarSchema", () => {
  it("accepts any non-empty string", () => {
    expect(otorgarSchema.safeParse({ accion: "custom" }).success).toBe(true);
  });

  it("rejects empty string", () => {
    expect(otorgarSchema.safeParse({ accion: "" }).success).toBe(false);
  });
});

// ── discountValidateSchema ───────────────────────────────────────────

describe("discountValidateSchema", () => {
  it("accepts a code", () => {
    expect(discountValidateSchema.safeParse({ code: "RIZO-ABC123" }).success).toBe(true);
  });

  it("rejects empty code", () => {
    expect(discountValidateSchema.safeParse({ code: "" }).success).toBe(false);
  });
});

// ── loyaltyDiscountSchema ────────────────────────────────────────────

describe("loyaltyDiscountSchema", () => {
  it("accepts valid email", () => {
    expect(loyaltyDiscountSchema.safeParse({ email: "a@b.com" }).success).toBe(true);
  });
});

// ── userMeSchema ─────────────────────────────────────────────────────

describe("userMeSchema", () => {
  it("accepts just an id", () => {
    expect(userMeSchema.safeParse({ id: "abc" }).success).toBe(true);
  });

  it("accepts just an email", () => {
    expect(userMeSchema.safeParse({ email: "a@b.com" }).success).toBe(true);
  });

  it("rejects when neither email nor id present", () => {
    expect(userMeSchema.safeParse({}).success).toBe(false);
  });
});

// ── userUpdateSchema ─────────────────────────────────────────────────

describe("userUpdateSchema", () => {
  it("accepts empty object (all optional)", () => {
    expect(userUpdateSchema.safeParse({}).success).toBe(true);
  });

  it("validates latitude range", () => {
    expect(userUpdateSchema.safeParse({ latitude: 91 }).success).toBe(false);
    expect(userUpdateSchema.safeParse({ latitude: -91 }).success).toBe(false);
    expect(userUpdateSchema.safeParse({ latitude: 45 }).success).toBe(true);
  });

  it("validates longitude range", () => {
    expect(userUpdateSchema.safeParse({ longitude: 181 }).success).toBe(false);
    expect(userUpdateSchema.safeParse({ longitude: -181 }).success).toBe(false);
    expect(userUpdateSchema.safeParse({ longitude: -99 }).success).toBe(true);
  });

  it("accepts valid rol values", () => {
    for (const rol of ["RIZADA", "MARCA", "ESTILISTA"]) {
      expect(userUpdateSchema.safeParse({ rol }).success).toBe(true);
    }
  });

  it("rejects invalid rol", () => {
    expect(userUpdateSchema.safeParse({ rol: "ADMIN" }).success).toBe(false);
  });
});

// ── productReviewFormSchema ──────────────────────────────────────────

describe("productReviewFormSchema", () => {
  it("accepts rating 1-5 with valid curlType", () => {
    for (let rating = 1; rating <= 5; rating++) {
      expect(productReviewFormSchema.safeParse({ rating, curlType: "3A" }).success).toBe(true);
    }
  });

  it("rejects rating 0 and 6", () => {
    expect(productReviewFormSchema.safeParse({ rating: 0, curlType: "3A" }).success).toBe(false);
    expect(productReviewFormSchema.safeParse({ rating: 6, curlType: "3A" }).success).toBe(false);
  });

  it("rejects invalid curlType", () => {
    expect(productReviewFormSchema.safeParse({ rating: 3, curlType: "5A" }).success).toBe(false);
    expect(productReviewFormSchema.safeParse({ rating: 3, curlType: "abc" }).success).toBe(false);
  });

  it("rejects content over 1000 chars", () => {
    expect(productReviewFormSchema.safeParse({ rating: 4, curlType: "2B", content: "x".repeat(1001) }).success).toBe(false);
  });
});

// ── diagnosticoSchema ────────────────────────────────────────────────

describe("diagnosticoSchema", () => {
  it("accepts when at least one field is provided", () => {
    expect(diagnosticoSchema.safeParse({ curlPattern: "3A" }).success).toBe(true);
    expect(diagnosticoSchema.safeParse({ hairType: "ondulado", porosity: "media" }).success).toBe(true);
  });

  it("rejects when all fields are empty/absent", () => {
    expect(diagnosticoSchema.safeParse({}).success).toBe(false);
  });
});

// ── credentialRequestSchema ──────────────────────────────────────────

describe("credentialRequestSchema", () => {
  const validWallet = "G" + "A".repeat(55);

  it("accepts valid credential types", () => {
    for (const t of ["curl_specialist", "natural_hair", "loc_stylist", "color_specialist"]) {
      expect(credentialRequestSchema.safeParse({ wallet: validWallet, credentialType: t }).success).toBe(true);
    }
  });

  it("rejects invalid wallet format", () => {
    expect(credentialRequestSchema.safeParse({ wallet: "XBCD", credentialType: "natural_hair" }).success).toBe(false);
  });

  it("rejects unknown credential type", () => {
    expect(credentialRequestSchema.safeParse({ wallet: validWallet, credentialType: "unknown" }).success).toBe(false);
  });
});

// ── walletChallengeSchema ────────────────────────────────────────────

describe("walletChallengeSchema", () => {
  const validWallet = "G" + "B".repeat(55);

  it("accepts valid stellar address", () => {
    expect(walletChallengeSchema.safeParse({ stellarAddress: validWallet }).success).toBe(true);
  });

  it("rejects address not starting with G", () => {
    expect(walletChallengeSchema.safeParse({ stellarAddress: "X" + "A".repeat(55) }).success).toBe(false);
  });

  it("rejects address shorter than 56 chars", () => {
    expect(walletChallengeSchema.safeParse({ stellarAddress: "GABC" }).success).toBe(false);
  });
});

// ── walletVerifySchema ───────────────────────────────────────────────

describe("walletVerifySchema", () => {
  const validWallet = "G" + "C".repeat(55);

  it("accepts valid input", () => {
    expect(
      walletVerifySchema.safeParse({
        stellarAddress: validWallet,
        nonce: "1234567890123456",
        signature: "signaturedata",
      }).success
    ).toBe(true);
  });

  it("rejects nonce shorter than 16 chars", () => {
    expect(
      walletVerifySchema.safeParse({
        stellarAddress: validWallet,
        nonce: "short",
        signature: "sig",
      }).success
    ).toBe(false);
  });
});
