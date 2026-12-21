/**
 * Integration tests for POST /api/pago
 *
 * Strategy: mock every I/O boundary (Horizon, Prisma, next-auth, loyalty
 * contract, email, rate limiter) and exercise the route handler directly.
 * No real database or Stellar network is touched.
 */

// ─── Mocks must be declared before any import that transitively loads them ───

jest.mock("next-auth", () => ({
  getServerSession: jest.fn(),
}));

jest.mock("@/lib/db", () => ({
  prisma: {
    user: { findUnique: jest.fn(), update: jest.fn() },
    product: { findMany: jest.fn() },
    discountCode: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
    purchase: {
      create: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    tokenTransaction: { create: jest.fn() },
    $transaction: jest.fn(),
  },
}));

jest.mock("@/lib/loyaltyContract", () => ({
  checkDiscount: jest.fn(),
  registerPurchase: jest.fn(),
}));

jest.mock("@/lib/email", () => ({
  sendPurchaseConfirmationEmail: jest.fn(),
}));

jest.mock("@/lib/rateLimit", () => ({
  checkRateLimit: jest.fn(),
}));

// Stellar SDK: mock only the Horizon.Server class used by the route.
// The route creates `server` at module load time, so we provide a stable
// mock instance that tests can configure via `mockHorizonServer`.
const mockHorizonServer = {
  loadAccount: jest.fn(),
  submitTransaction: jest.fn(),
  transactions: jest.fn(),
  operations: jest.fn(),
};

jest.mock("@stellar/stellar-sdk", () => {
  const actual = jest.requireActual("@stellar/stellar-sdk");
  return {
    ...actual,
    Horizon: {
      ...actual.Horizon,
      Server: jest.fn().mockImplementation(() => mockHorizonServer),
    },
  };
});

// ─── Imports ──────────────────────────────────────────────────────────────────

import { POST } from "@/app/api/pago/route";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/db";
import { checkDiscount, registerPurchase } from "@/lib/loyaltyContract";
import { sendPurchaseConfirmationEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rateLimit";
import { Keypair } from "@stellar/stellar-sdk";
import { NextRequest } from "next/server";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const RIZO_WALLET = process.env.NEXT_PUBLIC_RIZO_WALLET_ADDRESS!;
const USDC_ISSUER_TESTNET =
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

/** Generate a fresh Stellar keypair for each test. */
function makeKeypair() {
  return Keypair.random();
}

/** Build a minimal NextRequest with the given JSON body. */
function makeRequest(body: Record<string, unknown>): NextRequest {
  return new NextRequest("http://localhost/api/pago", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Read the JSON body of a NextResponse. */
async function json(res: Awaited<ReturnType<typeof POST>>) {
  return res.json();
}

// ─── Shared fixture data ───────────────────────────────────────────────────────

const USER_EMAIL = "test@rizo.app";
const PRODUCT_ID = "prod_001";

const userKeypair = makeKeypair();

const BASE_USER = {
  id: "user_001",
  email: USER_EMAIL,
  name: "Tester",
  tokens: 0,
  stellarPublicKey: userKeypair.publicKey(),
  stellarSecretKey: userKeypair.secret(), // plain secret (backward-compat path)
};

const BASE_PRODUCT = {
  id: PRODUCT_ID,
  name: "Rizo Curl Cream",
  price: 10.0,   // 10 USDC
  tokenPrice: 5,
};

const VALID_TX_HASH =
  "abc1230000000000000000000000000000000000000000000000000000000001";

/** Configure the shared Horizon.Server mock for a test. */
function setupHorizonMock(overrides: {
  txRecord?: Record<string, unknown>;
  opsRecords?: unknown[];
  submitHash?: string;
  submitThrow?: Error;
} = {}) {
  const txRecord = overrides.txRecord ?? {
    source_account: userKeypair.publicKey(),
  };
  const opsRecords = overrides.opsRecords ?? [
    {
      type: "payment",
      asset_code: "USDC",
      asset_issuer: USDC_ISSUER_TESTNET,
      amount: "10.0000000",
    },
  ];

  mockHorizonServer.loadAccount.mockResolvedValue({
    accountId: () => userKeypair.publicKey(),
    sequenceNumber: () => "1000",
    incrementSequenceNumber: jest.fn(),
    sequence: "1000",
    balances: [],
    signers: [],
    flags: {},
    thresholds: { low_threshold: 0, med_threshold: 0, high_threshold: 0 },
    data_attr: {},
    subentry_count: 0,
    home_domain: "",
    inflation_dest: null,
  });

  if (overrides.submitThrow) {
    mockHorizonServer.submitTransaction.mockRejectedValue(overrides.submitThrow);
  } else {
    mockHorizonServer.submitTransaction.mockResolvedValue({
      hash: overrides.submitHash ?? VALID_TX_HASH,
    });
  }

  mockHorizonServer.transactions.mockReturnValue({
    transaction: jest.fn().mockReturnValue({
      call: jest.fn().mockResolvedValue(txRecord),
    }),
  });

  mockHorizonServer.operations.mockReturnValue({
    forTransaction: jest.fn().mockReturnValue({
      call: jest.fn().mockResolvedValue({ records: opsRecords }),
    }),
  });
}

/** Set up Prisma mocks for the happy path. */
function setupPrismaMocks(overrides: {
  user?: Partial<typeof BASE_USER> | null;
  product?: typeof BASE_PRODUCT | null;
  pendingPurchase?: { id: string };
  transactionResolve?: { compra: { id: string }; updatedUser: { tokens: number } };
  transactionThrow?: Error;
} = {}) {
  const user = overrides.user === null ? null : { ...BASE_USER, ...overrides.user };
  const product = overrides.product === null ? null : (overrides.product ?? BASE_PRODUCT);
  const pendingPurchase = overrides.pendingPurchase ?? { id: "purchase_001" };
  const transactionResult = overrides.transactionResolve ?? {
    compra: { id: pendingPurchase.id },
    updatedUser: { tokens: BASE_USER.tokens + BASE_PRODUCT.tokenPrice },
  };

  (prisma.user.findUnique as jest.Mock).mockResolvedValue(user);
  (prisma.product.findMany as jest.Mock).mockResolvedValue(
    product ? [product] : []
  );
  (prisma.purchase.create as jest.Mock).mockResolvedValue(pendingPurchase);
  (prisma.discountCode.findFirst as jest.Mock).mockResolvedValue(null);

  if (overrides.transactionThrow) {
    (prisma.$transaction as jest.Mock).mockRejectedValue(overrides.transactionThrow);
  } else {
    (prisma.$transaction as jest.Mock).mockImplementation(async (fn: (tx: typeof prisma) => Promise<unknown>) =>
      fn(prisma)
    );
    (prisma.purchase.update as jest.Mock).mockResolvedValue(pendingPurchase);
    (prisma.user.update as jest.Mock).mockResolvedValue(transactionResult.updatedUser);
    (prisma.tokenTransaction.create as jest.Mock).mockResolvedValue({});
  }
}

// ─── beforeEach ───────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();

  // Rate limiter passes by default
  (checkRateLimit as jest.Mock).mockResolvedValue(null);

  // Authenticated session by default
  (getServerSession as jest.Mock).mockResolvedValue({
    user: { email: USER_EMAIL },
  });

  // Loyalty contract: no on-chain discount by default
  (checkDiscount as jest.Mock).mockResolvedValue(0);
  (registerPurchase as jest.Mock).mockResolvedValue(undefined);

  // Email: fire-and-forget, resolve silently
  (sendPurchaseConfirmationEmail as jest.Mock).mockResolvedValue({ success: true });
});

// ─── Tests ────────────────────────────────────────────────────────────────────

// ── 1. Valid payment ────────────────────────────────────────────────────────

describe("POST /api/pago — valid payment", () => {
  it("returns 200 with txHash and tokensGanados on success", async () => {
    setupHorizonMock();
    setupPrismaMocks();

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.txHash).toBe(VALID_TX_HASH);
    expect(body.txOnChain).toBe(true);
    expect(typeof body.tokensGanados).toBe("number");
    expect(body.purchaseId).toBeDefined();
  });

  it("creates a PENDING purchase before submitting to Stellar", async () => {
    setupHorizonMock();
    setupPrismaMocks();

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    await POST(req);

    expect(prisma.purchase.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "PENDING", stellarTxHash: null }),
      })
    );
  });

  it("fires the loyalty registerPurchase as a side effect when LOYALTY_CONTRACT_ID is set", async () => {
    process.env.LOYALTY_CONTRACT_ID = "CLOYALTY123";
    setupHorizonMock();
    setupPrismaMocks();

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    await POST(req);

    // Give the fire-and-forget promise a tick to execute
    await new Promise((r) => setImmediate(r));

    expect(registerPurchase).toHaveBeenCalled();
    process.env.LOYALTY_CONTRACT_ID = "";
  });
});

// ── 2. Wrong amount / product not found ────────────────────────────────────

describe("POST /api/pago — product not found", () => {
  it("returns 404 when the product does not exist in the catalog", async () => {
    setupHorizonMock();
    setupPrismaMocks({ product: null });

    const req = makeRequest({ userEmail: USER_EMAIL, productId: "nonexistent", paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(404);
    expect(body.error).toMatch(/Producto no encontrado/i);
  });

  it("returns 404 when only some items in a multi-item cart exist", async () => {
    setupHorizonMock();
    // findMany returns only 1 of 2 requested products
    (prisma.product.findMany as jest.Mock).mockResolvedValue([BASE_PRODUCT]);
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(BASE_USER);

    const req = makeRequest({
      userEmail: USER_EMAIL,
      items: [
        { id: PRODUCT_ID, quantity: 1 },
        { id: "missing_product", quantity: 1 },
      ],
      paymentAsset: "USDC",
    });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(404);
    expect(body.error).toMatch(/Producto no encontrado/i);
  });
});

// ── 3. Wrong destination / XLM payment ─────────────────────────────────────

describe("POST /api/pago — wrong payment asset", () => {
  it("returns 400 when paymentAsset is XLM", async () => {
    setupHorizonMock();
    setupPrismaMocks();

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "XLM" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/XLM/i);
  });
});

// ── 4. Reused tx hash (idempotency) ────────────────────────────────────────

describe("POST /api/pago — idempotency (reused tx hash)", () => {
  it("returns 200 with idempotent:true when the hash already exists", async () => {
    setupHorizonMock();
    setupPrismaMocks();

    // Simulate a P2002 unique-constraint violation on stellarTxHash
    const uniqueViolation = Object.assign(new Error("Unique constraint"), {
      code: "P2002",
    });
    (prisma.$transaction as jest.Mock).mockRejectedValue(uniqueViolation);
    (prisma.purchase.findUnique as jest.Mock).mockResolvedValue({
      id: "existing_purchase_001",
      stellarTxHash: VALID_TX_HASH,
      status: "COMPLETED",
    });

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.idempotent).toBe(true);
    expect(body.txHash).toBe(VALID_TX_HASH);
  });
});

// ── 5. Unauthenticated request ──────────────────────────────────────────────

describe("POST /api/pago — unauthenticated", () => {
  it("returns 401 when there is no active session", async () => {
    (getServerSession as jest.Mock).mockResolvedValue(null);

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(401);
    expect(body.error).toMatch(/autenticado/i);
  });

  it("returns 403 when the session email does not match the request email", async () => {
    (getServerSession as jest.Mock).mockResolvedValue({
      user: { email: "other@rizo.app" },
    });

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/autorizado/i);
  });
});

// ── 6. Loyalty call failure — purchase still saved ─────────────────────────

describe("POST /api/pago — loyalty call failure", () => {
  it("still returns 200 and saves the purchase when registerPurchase throws", async () => {
    process.env.LOYALTY_CONTRACT_ID = "CLOYALTY123";

    setupHorizonMock();
    setupPrismaMocks();
    (registerPurchase as jest.Mock).mockRejectedValue(
      new Error("Soroban RPC timeout")
    );

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    // The purchase was recorded in the DB regardless of the loyalty failure
    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.txHash).toBeDefined();

    // Give the fire-and-forget promise a tick to execute
    await new Promise((r) => setImmediate(r));
    expect(registerPurchase).toHaveBeenCalled();

    process.env.LOYALTY_CONTRACT_ID = "";
  });
});

// ── 7. Stellar submission failure ──────────────────────────────────────────

describe("POST /api/pago — Stellar submission failure", () => {
  it("returns 502 and marks the purchase FAILED when Stellar rejects the tx", async () => {
    setupHorizonMock({ submitThrow: new Error("Horizon 400: op_underfunded") });
    setupPrismaMocks();

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(502);
    expect(body.error).toMatch(/pago/i);

    expect(prisma.purchase.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: "FAILED" }),
      })
    );
  });
});

// ── 8. User not found ──────────────────────────────────────────────────────

describe("POST /api/pago — user not found", () => {
  it("returns 404 when the authenticated email has no user record", async () => {
    setupHorizonMock();
    setupPrismaMocks({ user: null });

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(404);
    expect(body.error).toMatch(/usuario/i);
  });
});

// ── 9. Missing Stellar wallet ──────────────────────────────────────────────

describe("POST /api/pago — missing Stellar wallet", () => {
  it("returns 409 when the user has no Stellar keypair configured", async () => {
    setupHorizonMock();
    setupPrismaMocks({
      user: { stellarPublicKey: null as unknown as string, stellarSecretKey: null as unknown as string },
    });

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    const body = await json(res);

    expect(res.status).toBe(409);
    expect(body.error).toMatch(/wallet/i);
  });
});

// ── 10. Rate limit ─────────────────────────────────────────────────────────

describe("POST /api/pago — rate limit", () => {
  it("returns 429 when the rate limiter blocks the request", async () => {
    const { NextResponse } = await import("next/server");
    (checkRateLimit as jest.Mock).mockResolvedValue(
      NextResponse.json({ error: "Rate limit exceeded. Try again in 60s." }, { status: 429 })
    );

    const req = makeRequest({ userEmail: USER_EMAIL, productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);

    expect(res.status).toBe(429);
  });
});

// ── 11. Validation errors ──────────────────────────────────────────────────

describe("POST /api/pago — request validation", () => {
  it("returns 400 when userEmail is missing", async () => {
    const req = makeRequest({ productId: PRODUCT_ID, paymentAsset: "USDC" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 when neither productId nor items are provided", async () => {
    const req = makeRequest({ userEmail: USER_EMAIL, paymentAsset: "USDC" });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
