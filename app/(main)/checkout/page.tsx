"use client";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useAccesly } from "accesly";
import { useCartStore } from "@/store/cartStore";
import { useCheckoutAccount } from "@/hooks/useCheckoutAccount";
import { useDiscountCode } from "@/hooks/useDiscountCode";
import { useCheckoutPayment } from "@/hooks/useCheckoutPayment";
import { useHasMounted } from "@/hooks/useHasMounted";
import { CheckoutHeader } from "@/components/checkout/CheckoutHeader";
import { OrderSummary } from "@/components/checkout/OrderSummary";
import { PointsBanner } from "@/components/checkout/PointsBanner";
import { DiscountCodeCard } from "@/components/checkout/DiscountCodeCard";
import { PaymentMethodCard } from "@/components/checkout/PaymentMethodCard";
import { TotalBreakdown } from "@/components/checkout/TotalBreakdown";
import { CheckoutActions } from "@/components/checkout/CheckoutActions";
import RecargarSaldoModal from "@/components/wallet/RecargarSaldoModal";
import { useState } from "react";

const MXN_PER_USDC = 19;
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { wallet, connect } = useAccesly();
  const items = useCartStore((state) => state.items);

  const userEmail = session?.user?.email || wallet?.email;
  const estaLogueado = !!userEmail;

  const { saldoUSDC, descuento, refrescarSaldo } = useCheckoutAccount(userEmail);
  const codigo = useDiscountCode();
  const [modalRecarga, setModalRecarga] = useState(false);
  const { codigoAplicado } = codigo;

  const subtotal = items.reduce((sum, item) => sum + item.precioMXN * item.quantity, 0);
  const totalTokens = items.reduce((sum, item) => sum + item.tokens * item.quantity, 0);
  const productName = items.map(item => `${item.nombre} x${item.quantity}`).join(", ");
  const [saldoUSDC, setSaldoUSDC] = useState(0);
  const [stellarAddress, setStellarAddress] = useState<string | null>(null);
  const [saldoSimulado, setSaldoSimulado] = useState(0);
  const [pagando, setPagando] = useState(false);
  const [errorPago, setErrorPago] = useState<string | null>(null);
  const [modalRecarga, setModalRecarga] = useState(false);
  const [montoRecarga, setMontoRecarga] = useState(200);
  const [recargado, setRecargado] = useState(false);
  const [descuento, setDescuento] = useState(0); // loyalty tier: 0, 10 o 15
  const [codigoInput, setCodigoInput] = useState("");
  const [codigoAplicado, setCodigoAplicado] = useState<{ code: string; discount: number; description: string } | null>(null);
  const [validandoCodigo, setValidandoCodigo] = useState(false);
  const [errorCodigo, setErrorCodigo] = useState<string | null>(null);

  const userEmail = session?.user?.email || wallet?.email;
  const estaLogueado = !!userEmail;

  // Descuento efectivo: el mayor entre loyalty tier y código canjeado
  const descuentoEfectivo = Math.max(descuento, codigoAplicado?.discount ?? 0);
  const fuenteDescuento = codigoAplicado && codigoAplicado.discount >= descuento
    ? `Código ${codigoAplicado.code}`
    : descuento > 0 ? "Descuento lealtad RIZO" : "";

  // Saldo total en MXN
  const saldoMXN = Math.round(saldoUSDC * MXN_PER_USDC);
  const precioConDescuento = items.length
    ? Math.round(subtotal * (1 - descuentoEfectivo / 100))
    : 0;
  const tienesSaldo = items.length ? saldoMXN >= precioConDescuento : false;

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Cargar saldo interno del usuario
  useEffect(() => {
    if (!userEmail) return;
    fetch(`/api/user/balances?email=${encodeURIComponent(userEmail)}`)
      .then((r) => r.json())
      .then((data) => {
        if (typeof data.usdc === "number") setSaldoUSDC(data.usdc);
        if (typeof data.stellarAddress === "string") setStellarAddress(data.stellarAddress);
      })
      .catch(() => {});
  }, [userEmail]);

  // Obtener descuento por lealtad desde el contrato Soroban
  useEffect(() => {
    if (!userEmail) return;
    fetch(`/api/loyalty/discount?email=${encodeURIComponent(userEmail)}`)
      .then((r) => r.json())
      .then((data) => { if (typeof data.discount === "number") setDescuento(data.discount); })
      .catch(() => {});
  }, [userEmail]);

  const handleSimularRecarga = () => {
    if (!DEMO_MODE) return;
    setSaldoSimulado((prev) => prev + montoRecarga);
    setRecargado(true);
    setTimeout(() => {
      setModalRecarga(false);
      setRecargado(false);
    }, 1500);
  };

  const handleAplicarCodigo = async () => {
    const code = codigoInput.trim().toUpperCase();
    if (!code) return;
    setValidandoCodigo(true);
    setErrorCodigo(null);
    try {
      const res = await fetch(`/api/discount/validate?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (!data.valid) {
        setErrorCodigo(data.error || "Código inválido");
        setCodigoAplicado(null);
      } else {
        setCodigoAplicado({ code, discount: data.discount, description: data.description });
        setCodigoInput("");
      }
    } catch {
      setErrorCodigo("Error al validar el código");
    } finally {
      setValidandoCodigo(false);
    }
  };

  const handlePagar = async () => {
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
          ...(codigoAplicado ? { discountCode: codigoAplicado.code } : {}),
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
        producto: productName,
        precioMXN: precioConDescuento,
        precioOriginal: subtotal,
        descuentoAplicado: descuentoEfectivo,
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
            onTopUp={() => setModalRecarga(true)}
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
          onTopUp={() => setModalRecarga(true)}
        />
      </div>

      <RecargarSaldoModal
        isOpen={modalRecarga}
        onClose={() => setModalRecarga(false)}
        userEmail={userEmail || ""}
        onSuccess={refrescarSaldo}
      />
    </div>
  );
}
