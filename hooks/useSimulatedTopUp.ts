"use client";
import { useState } from "react";

/**
 * Demo-only top-up: adds MXN to a local balance so checkout can be tested
 * before real payment rails exist. The chosen amount survives closing the modal.
 */
export function useSimulatedTopUp() {
  const [saldoSimulado, setSaldoSimulado] = useState(0);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [montoRecarga, setMontoRecarga] = useState(200);
  const [recargado, setRecargado] = useState(false);

  const simularRecarga = () => {
    setSaldoSimulado((prev) => prev + montoRecarga);
    setRecargado(true);
    setTimeout(() => {
      setModalAbierto(false);
      setRecargado(false);
    }, 1500);
  };

  return {
    saldoSimulado,
    modalAbierto,
    abrirModal: () => setModalAbierto(true),
    cerrarModal: () => setModalAbierto(false),
    montoRecarga,
    setMontoRecarga,
    recargado,
    simularRecarga,
  };
}
