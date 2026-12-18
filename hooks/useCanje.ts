"use client";
import { useState } from "react";
import type { Canje, ModalState } from "@/components/tokens/types";

/**
 * State machine for the "redeem points for a discount code" modal.
 * `onSuccess` runs after a code is issued so the caller can refresh the balance.
 */
export function useCanje(userEmail: string | null | undefined, onSuccess: () => void) {
  const [modalState, setModalState] = useState<ModalState>("idle");
  const [canjeSeleccionado, setCanjeSeleccionado] = useState<Canje | null>(null);
  const [codigoGenerado, setCodigoGenerado] = useState("");
  const [codigoActivo, setCodigoActivo] = useState(""); // cuando ya_activo
  const [copiado, setCopiado] = useState(false);
  const [errorCanje, setErrorCanje] = useState("");

  const abrirModal = (canje: Canje) => {
    setCanjeSeleccionado(canje);
    setCodigoGenerado("");
    setCodigoActivo("");
    setErrorCanje("");
    setCopiado(false);
    setModalState("confirming");
  };

  const cerrarModal = () => {
    setModalState("idle");
    setCanjeSeleccionado(null);
  };

  const reintentar = () => setModalState("confirming");

  const handleCanjear = async () => {
    if (!canjeSeleccionado || !userEmail) return;
    setModalState("loading");
    try {
      const res = await fetch("/api/tokens/canjear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ canjeType: canjeSeleccionado.type }),
      });
      const json = await res.json();

      if (res.status === 401) {
        setErrorCanje("Inicia sesión con tu correo para canjear tus tokens.");
        setModalState("error");
        return;
      }

      if (res.status === 409) {
        // Ya tiene un código activo
        setCodigoActivo(json.code ?? "");
        setModalState("ya_activo");
        return;
      }

      if (!json.success) {
        setErrorCanje(json.error || "Error al canjear");
        setModalState("error");
        return;
      }

      setCodigoGenerado(json.code);
      setModalState("success");
      onSuccess(); // refrescar balance
    } catch {
      setErrorCanje("Error de conexion. Intenta de nuevo.");
      setModalState("error");
    }
  };

  const copiarCodigo = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      // fallback silencioso
    }
  };

  return {
    modalState,
    canjeSeleccionado,
    codigoGenerado,
    codigoActivo,
    copiado,
    errorCanje,
    abrirModal,
    cerrarModal,
    reintentar,
    handleCanjear,
    copiarCodigo,
  };
}
