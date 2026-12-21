import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthUser } from "@/lib/getAuthUser";
import { generateDiscountCode } from "@/lib/generateCode";
import { checkRateLimit } from "@/lib/rateLimit";
import { validateBody, canjearSchema } from "@/lib/validations";
import { burnTokens } from "@/lib/loyaltyContract";

const CANJE_CONFIG: Record<
  string,
  { discount: number; tokens: number; description: string }
> = {
  DESCUENTO_5: {
    discount: 5,
    tokens: 100,
    description: "Descuento 5% en cualquier producto",
  },
  DESCUENTO_10: {
    discount: 10,
    tokens: 200,
    description: "Descuento 10% en productos seleccionados",
  },
  DESCUENTO_20: {
    discount: 20,
    tokens: 400,
    description: "Descuento 20% en tu proxima cita",
  },
};

export async function POST(req: NextRequest) {
  // Rate limit
  const rlError = await checkRateLimit(req);
  if (rlError) return rlError;

  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  // Validate body
  const { data, error: valError } = await validateBody(req, canjearSchema);
  if (valError) return valError;

  const { canjeType } = data!;
  const config = CANJE_CONFIG[canjeType];

  try {
    // Verify the user has a Stellar secret key configured for signing the burn
    if (!user.stellarSecretKey) {
      return NextResponse.json(
        { error: "Cuenta Stellar no configurada" },
        { status: 400 }
      );
    }

    if (user.tokens < config.tokens) {
      return NextResponse.json(
        { error: "Tokens insuficientes" },
        { status: 400 }
      );
    }

    // Block duplicate active codes before touching anything
    const codigoActivo = await prisma.discountCode.findFirst({
      where: {
        userId: user.id,
        type: canjeType,
        used: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (codigoActivo) {
      return NextResponse.json(
        { error: "Ya tienes este descuento activo", code: codigoActivo.code },
        { status: 409 }
      );
    }

    // ── On-chain burn FIRST ──────────────────────────────────────────────────
    // Only commit DB changes if the contract call succeeds.
    // A failed burn throws here and the catch block returns 502 without
    // creating any DiscountCode or TokenTransaction.
    let stellarTxHash: string;
    try {
      stellarTxHash = await burnTokens(user.stellarSecretKey, config.tokens);
    } catch (burnErr) {
      console.error("[/api/tokens/canjear] on-chain burn failed:", burnErr);
      return NextResponse.json(
        { error: "Error al quemar tokens on-chain" },
        { status: 502 }
      );
    }

    // ── Atomic DB transaction (only reached on successful burn) ─────────────
    const code = generateDiscountCode();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const [, discountCode] = await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { tokens: { decrement: config.tokens } },
      }),
      prisma.discountCode.create({
        data: {
          code,
          userId: user.id,
          type: canjeType,
          description: config.description,
          discount: config.discount,
          tokensUsed: config.tokens,
          expiresAt,
        },
      }),
      prisma.tokenTransaction.create({
        data: {
          userId: user.id,
          amount: -config.tokens,
          type: "CANJE",
          reason: `Canje: ${config.description}`,
          stellarTxHash,
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      code: discountCode.code,
      discount: discountCode.discount,
      description: discountCode.description,
      expiresAt: discountCode.expiresAt,
      stellarTxHash,
    });
  } catch (error) {
    console.error("[/api/tokens/canjear]", error);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
}
