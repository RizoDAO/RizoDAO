"use client";
import { useEffect, useState } from "react";

/**
 * Loads what checkout needs to know about the buyer: their internal USDC
 * balance and the loyalty discount tier (0, 10 or 15) from the Soroban contract.
 */
export function useCheckoutAccount(userEmail: string | null | undefined) {
  const [saldoUSDC, setSaldoUSDC] = useState(0);
  const [descuento, setDescuento] = useState(0); // loyalty tier: 0, 10 o 15

  // Cargar saldo interno del usuario
  useEffect(() => {
    if (!userEmail) return;
    fetch(`/api/user/balances?email=${encodeURIComponent(userEmail)}`)
      .then((r) => r.json())
      .then((data) => { if (typeof data.usdc === "number") setSaldoUSDC(data.usdc); })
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

  const refrescarSaldo = async () => {
    if (!userEmail) return;
    try {
      const r = await fetch(`/api/user/balances?email=${encodeURIComponent(userEmail)}`);
      const data = await r.json();
      if (typeof data.usdc === "number") setSaldoUSDC(data.usdc);
    } catch {
      // ignore
    }
  };

  return { saldoUSDC, descuento, refrescarSaldo };
}
