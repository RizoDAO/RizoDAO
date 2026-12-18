"use client";
import { useState } from "react";

export type CodigoAplicado = { code: string; discount: number; description: string };

/** Input, validation and applied state for a redeemed discount code at checkout. */
export function useDiscountCode() {
  const [codigoInput, setCodigoInput] = useState("");
  const [codigoAplicado, setCodigoAplicado] = useState<CodigoAplicado | null>(null);
  const [validandoCodigo, setValidandoCodigo] = useState(false);
  const [errorCodigo, setErrorCodigo] = useState<string | null>(null);

  const cambiarInput = (value: string) => {
    setCodigoInput(value.toUpperCase());
    setErrorCodigo(null);
  };

  const quitarCodigo = () => setCodigoAplicado(null);

  const aplicarCodigo = async () => {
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

  return {
    codigoInput,
    codigoAplicado,
    validandoCodigo,
    errorCodigo,
    cambiarInput,
    aplicarCodigo,
    quitarCodigo,
  };
}
