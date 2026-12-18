import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

// ---------------------------------------------------------------------------
// Mocks (hoisted by vitest)
// ---------------------------------------------------------------------------

vi.mock('next-auth', () => ({
  getServerSession: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  authOptions: {},
}));

vi.mock('@/lib/db', () => ({
  prisma: {
    purchase: {
      create: vi.fn(),
      update: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

vi.mock('@/lib/encryption', () => ({
  decryptSecret: vi.fn(),
}));

vi.mock('@/lib/email', () => ({
  sendPurchaseConfirmationEmail: vi.fn(),
}));

vi.mock('@/lib/loyaltyContract', () => ({
  checkDiscount: vi.fn(),
  registerPurchase: vi.fn(),
}));

vi.mock('@/lib/rateLimit', () => ({
  checkRateLimit: vi.fn(),
}));

vi.mock('@stellar/stellar-sdk', async () => {
  const actual = await vi.importActual<typeof import('@stellar/stellar-sdk')>(
    '@stellar/stellar-sdk'
  );
  return {
    ...actual,
    Horizon: {
      ...actual.Horizon,
      Server: vi.fn().mockImplementation(() => ({
        loadAccount: vi.fn(),
        submitTransaction: vi.fn(),
        transactions: vi.fn(),
        operations: vi.fn(),
      })),
    },
  };
});

// ---------------------------------------------------------------------------
// Imports after mocks
// ---------------------------------------------------------------------------

import { getServerSession } from 'next-auth';
import { prisma } from '@/lib/db';
import { decryptSecret } from '@/lib/encryption';
import { sendPurchaseConfirmationEmail } from '@/lib/email';
import { checkDiscount, registerPurchase } from '@/lib/loyaltyContract';
import { checkRateLimit } from '@/lib/rateLimit';
import { Horizon } from '@stellar/stellar-sdk';
import { POST } from '@/app/api/pago/route';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const RIZO_WALLET = 'GRIZOWALLETADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';
const USER_WALLET = 'GUSERWALLETADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';
const TX_HASH = 'a'.repeat(64);
const USER_ID = 'user-123';
const PURCHASE_ID = 'purchase-456';

function makeRequest(body: Record<string, unknown>) {
  return new NextRequest('http://localhost:3000/api/pago', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}) {
  return {
    txHash: TX_HASH,
    amount: 100,
    ...overrides,
  };
}

function mockSession() {
  vi.mocked(getServerSession).mockResolvedValue({
    user: { id: USER_ID, email: 'user@example.com', name: 'Test User' },
    expires: '2099-01-01',
  } as never);
}

function mockHorizonTransaction(overrides: {
  amount?: string;
  destination?: string;
  successful?: boolean;
} = {}) {
  const {
    amount = '100.0000000',
    destination = RIZO_WALLET,
    successful = true,
  } = overrides;

  const operationsBuilder = {
    forTransaction: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    call: vi.fn().mockResolvedValue({
      records: [
        {
          type: 'payment',
          amount,
          destination,
          asset_type: 'native',
          from: USER_WALLET,
        },
      ],
    }),
  };

  const transactionsBuilder = {
    transaction: vi.fn().mockReturnThis(),
    call: vi.fn().mockResolvedValue({
      successful,
      hash: TX_HASH,
      source_account: USER_WALLET,
    }),
  };

  const serverInstance = {
    loadAccount: vi.fn().mockResolvedValue({ accountId: RIZO_WALLET }),
    submitTransaction: vi.fn(),
    transactions: vi.fn().mockReturnValue(transactionsBuilder),
    operations: vi.fn().mockReturnValue(operationsBuilder),
  };

  vi.mocked(Horizon.Server).mockImplementation(() => serverInstance as never);

  return { serverInstance, operationsBuilder, transactionsBuilder };
}

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe('POST /api/pago', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    process.env.NEXT_PUBLIC_RIZO_WALLET_ADDRESS = RIZO_WALLET;
    process.env.STELLAR_ENCRYPTION_KEY = 'test-encryption-key';

    mockSession();

    vi.mocked(checkRateLimit).mockResolvedValue({
      allowed: true,
      remaining: 9,
      reset: Date.now() + 60000,
    } as never);

    vi.mocked(decryptSecret).mockReturnValue(USER_WALLET);

    vi.mocked(checkDiscount).mockResolvedValue({
      discountPercent: 0,
      eligible: false,
    } as never);

    vi.mocked(registerPurchase).mockResolvedValue({
      success: true,
      txHash: TX_HASH,
    } as never);

    vi.mocked(sendPurchaseConfirmationEmail).mockResolvedValue(undefined as never);

    vi.mocked(prisma.purchase.create).mockResolvedValue({
      id: PURCHASE_ID,
      userId: USER_ID,
      stellarTxHash: TX_HASH,
      amount: 100,
      status: 'PENDING',
    } as never);

    vi.mocked(prisma.purchase.update).mockResolvedValue({
      id: PURCHASE_ID,
      userId: USER_ID,
      stellarTxHash: TX_HASH,
      amount: 100,
      status: 'COMPLETED',
    } as never);

    vi.mocked(prisma.purchase.findUnique).mockResolvedValue(null as never);
  });

  // -------------------------------------------------------------------------
  // 1. Valid payment
  // -------------------------------------------------------------------------
  it('processes a valid payment, creates PENDING then COMPLETED purchase, and registers loyalty purchase', async () => {
    mockHorizonTransaction({ amount: '100.0000000', destination: RIZO_WALLET });

    const res = await POST(makeRequest(validBody()));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);

    // Purchase created as PENDING
    expect(prisma.purchase.create).toHaveBeenCalledTimes(1);
    expect(prisma.purchase.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: USER_ID,
          stellarTxHash: TX_HASH,
          status: 'PENDING',
        }),
      })
    );

    // Purchase updated to COMPLETED
    expect(prisma.purchase.update).toHaveBeenCalledTimes(1);
    expect(prisma.purchase.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: PURCHASE_ID },
        data: expect.objectContaining({ status: 'COMPLETED' }),
      })
    );

    // Loyalty contract called
    expect(registerPurchase).toHaveBeenCalledTimes(1);
    expect(registerPurchase).toHaveBeenCalledWith(
      expect.objectContaining({
        userWallet: USER_WALLET,
        amount: expect.any(Number),
      })
    );

    // Confirmation email sent
    expect(sendPurchaseConfirmationEmail).toHaveBeenCalledTimes(1);
  });

  // -------------------------------------------------------------------------
  // 2. Wrong amount
  // -------------------------------------------------------------------------
  it('rejects a payment when the Horizon operation amount does not match the requested amount', async () => {
    mockHorizonTransaction({ amount: '50.0000000', destination: RIZO_WALLET });

    const res = await POST(makeRequest(validBody({ amount: 100 })));
    const json = await res.json();

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(json.success).toBe(false);

    // No purchase persisted, no loyalty registration
    expect(prisma.purchase.create).not.toHaveBeenCalled();
    expect(prisma.purchase.update).not.toHaveBeenCalled();
    expect(registerPurchase).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // 3. Wrong destination
  // -------------------------------------------------------------------------
  it('rejects a payment when the operation destination is not the Rizo wallet', async () => {
    mockHorizonTransaction({
      amount: '100.0000000',
      destination: 'GWRONGDESTINATIONXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
    });

    const res = await POST(makeRequest(validBody()));
    const json = await res.json();

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(json.success).toBe(false);

    expect(prisma.purchase.create).not.toHaveBeenCalled();
    expect(registerPurchase).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // 4. Reused tx hash (idempotency)
  // -------------------------------------------------------------------------
  it('returns idempotent success when the stellarTxHash was already used (P2002 unique violation)', async () => {
    mockHorizonTransaction({ amount: '100.0000000', destination: RIZO_WALLET });

    const p2002Error = Object.assign(new Error('Unique constraint failed'), {
      code: 'P2002',
      meta: { target: ['stellarTxHash'] },
    });
    vi.mocked(prisma.purchase.create).mockRejectedValueOnce(p2002Error as never);

    vi.mocked(prisma.purchase.findUnique).mockResolvedValueOnce({
      id: PURCHASE_ID,
      userId: USER_ID,
      stellarTxHash: TX_HASH,
      amount: 100,
      status: 'COMPLETED',
    } as never);

    const res = await POST(makeRequest(validBody()));
    const json = await res.json();

    // Idempotent: treated as success (or 200/409 depending on implementation),
    // but must NOT double-credit loyalty.
    expect([200, 409]).toContain(res.status);
    expect(json.success).toBe(true);

    // No double-crediting
    expect(registerPurchase).not.toHaveBeenCalled();
    expect(prisma.purchase.update).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // 5. Unauthenticated request
  // -------------------------------------------------------------------------
  it('returns 401 when there is no authenticated session', async () => {
    vi.mocked(getServerSession).mockResolvedValueOnce(null as never);

    const res = await POST(makeRequest(validBody()));
    const json = await res.json();

    expect(res.status).toBe(401);
    expect(json.success).toBe(false);

    expect(prisma.purchase.create).not.toHaveBeenCalled();
    expect(registerPurchase).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // 6. Loyalty contract failure
  // -------------------------------------------------------------------------
  it('still persists the purchase as COMPLETED when the loyalty contract call fails', async () => {
    mockHorizonTransaction({ amount: '100.0000000', destination: RIZO_WALLET });

    vi.mocked(registerPurchase).mockRejectedValueOnce(
      new Error('Loyalty contract call failed')
    );

    const res = await POST(makeRequest(validBody()));
    const json = await res.json();

    // Payment succeeded; loyalty failure should not fail the request
    expect(res.status).toBe(200);
    expect(json.success).toBe(true);

    // Purchase still created and marked COMPLETED
    expect(prisma.purchase.create).toHaveBeenCalledTimes(1);
    expect(prisma.purchase.update).toHaveBeenCalledTimes(1);
    expect(prisma.purchase.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: PURCHASE_ID },
        data: expect.objectContaining({ status: 'COMPLETED' }),
      })
    );

    // Loyalty was attempted
    expect(registerPurchase).toHaveBeenCalledTimes(1);
  });
});