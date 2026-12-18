"use client";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useAccesly } from "accesly";
import { useCartStore } from "@/store/cartStore";
import { useCheckoutAccount } from "@/hooks/useCheckoutAccount";
import { useDiscountCode } from "@/hooks/useDiscountCode";
import { useSimulatedTopUp } from "@/hooks/useSimulatedTopUp";
import { useCheckoutPayment } from "@/hooks/useCheckoutPayment";
import { useHasMounted } from "@/hooks/useHasMounted";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { OrderSummary } from "@/components/checkout/OrderSummary";
import { PointsBanner } from "@/components/checkout/PointsBanner";
import { DiscountCodeCard } from "@/components/checkout/DiscountCodeCard";
import { PaymentMethodCard } from "@/components/checkout/PaymentMethodCard";
import { TotalBreakdown } from "@/components/checkout/TotalBreakdown";
import { CheckoutActions } from "@/components/checkout/CheckoutActions";
import { TopUpModal } from "@/components/checkout/TopUpModal";

const MXN_PER_USDC = 19;

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { wallet, connect } = useAccesly();
  const items = useCartStore((state) => state.items);

  const userEmail = session?.user?.email || wallet?.email;
  const estaLogueado = !!userEmail;

  const { saldoUSDC, descuento } = useCheckoutAccount(userEmail);
  const codigo = useDiscountCode();
  const recarga = useSimulatedTopUp();
  const { codigoAplicado } = codigo;

  const subtotal = items.reduce((sum, item) => sum + item.precioMXN * item.quantity, 0);
  const totalTokens = items.reduce((sum, item) => sum + item.tokens * item.quantity, 0);
  const productName = items.map(item => `${item.nombre} x${item.quantity}`).join(", ");

  // Descuento efectivo: el mayor entre loyalty tier y código canjeado
  const descuentoEfectivo = Math.max(descuento, codigoAplicado?.discount ?? 0);
  const fuenteDescuento = codigoAplicado && codigoAplicado.discount >= descuento
    ? `Código ${codigoAplicado.code}`
    : descuento > 0 ? "Descuento lealtad RIZO" : "";

  // Saldo total en MXN
  const saldoMXN = Math.round(saldoUSDC * MXN_PER_USDC) + recarga.saldoSimulado;
  const precioConDescuento = items.length
    ? Math.round(subtotal * (1 - descuentoEfectivo / 100))
    : 0;
  const tienesSaldo = items.length ? saldoMXN >= precioConDescuento : false;

  const { pagando, errorPago, pagar } = useCheckoutPayment({
    userEmail,
    items,
    discountCode: codigoAplicado?.code,
    productName,
    precioConDescuento,
    subtotal,
    descuentoEfectivo,
  });

  const mounted = useHasMounted();

  if (!mounted) return null;
  if (!items.length) return <div className="p-8 text-center">
    <p>Tu carrito está vacío.</p>
    <button onClick={() => router.push("/tienda")}>Ir a la tienda</button>
  </div>;

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <CheckoutHeader onBack={() => router.back()} />

      <div className="px-4 py-6 max-w-lg mx-auto space-y-4">
        <OrderSummary items={items} />
        <PointsBanner totalTokens={totalTokens} />

        {estaLogueado && (
          <DiscountCodeCard
            codigoInput={codigo.codigoInput}
            codigoAplicado={codigoAplicado}
            validandoCodigo={codigo.validandoCodigo}
            errorCodigo={codigo.errorCodigo}
            onInputChange={codigo.cambiarInput}
            onApply={codigo.aplicarCodigo}
            onRemove={codigo.quitarCodigo}
          />
        )}

        {estaLogueado && (
          <PaymentMethodCard
            saldoMXN={saldoMXN}
            tienesSaldo={tienesSaldo}
            precioConDescuento={precioConDescuento}
            onTopUp={recarga.abrirModal}
          />
        )}

        <TotalBreakdown
          subtotal={subtotal}
          precioConDescuento={precioConDescuento}
          descuentoEfectivo={descuentoEfectivo}
          fuenteDescuento={fuenteDescuento}
        />

        <CheckoutActions
          estaLogueado={estaLogueado}
          pagando={pagando}
          tienesSaldo={tienesSaldo}
          errorPago={errorPago}
          onLogin={connect}
          onPay={pagar}
          onTopUp={recarga.abrirModal}
        />
      </div>

      {recarga.modalAbierto && (
        <TopUpModal
          montoRecarga={recarga.montoRecarga}
          recargado={recarga.recargado}
          onSelectMonto={recarga.setMontoRecarga}
          onSimular={recarga.simularRecarga}
          onClose={recarga.cerrarModal}
        />
      )}
    </div>
  );
}
