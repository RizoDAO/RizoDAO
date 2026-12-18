"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCartStore, type CartItem } from "@/store/cartStore";

type PaymentInput = {
  userEmail: string | null | undefined;
  items: CartItem[];
  discountCode: string | undefined;
  productName: string;
  precioConDescuento: number;
  subtotal: number;
  descuentoEfectivo: number;
};

/** Submits the order to /api/pago and moves to /pago-exitoso on success. */
export function useCheckoutPayment(input: PaymentInput) {
  const router = useRouter();
  const setPagoExitoso = useCartStore((state) => state.setPagoExitoso);
  const clearCart = useCartStore((state) => state.clearCart);
  const [pagando, setPagando] = useState(false);
  const [errorPago, setErrorPago] = useState<string | null>(null);

  const pagar = async () => {
    const { userEmail, items, discountCode } = input;
    if (!userEmail || !items.length || pagando) return;
    setPagando(true);
    setErrorPago(null);

    try {
      const res = await fetch("/api/pago", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          items: items.map(({ id, quantity }) => ({ id, quantity })),
          paymentAsset: "USDC",
          ...(discountCode ? { discountCode } : {}),
        }),
      });

      const data = await res.json();

      if (!data.success) {
        setErrorPago(data.error || "Error al procesar el pago");
        return;
      }

      setPagoExitoso({
        txHash: data.txHash,
        txOnChain: data.txOnChain,
        producto: input.productName,
        precioMXN: input.precioConDescuento,
        precioOriginal: input.subtotal,
        descuentoAplicado: input.descuentoEfectivo,
        tokens: data.tokensGanados,
      });
      clearCart();

      router.push("/pago-exitoso");
    } catch {
      setErrorPago("Error de conexion. Intenta de nuevo.");
    } finally {
      setPagando(false);
    }
  };

  return { pagando, errorPago, pagar };
}
