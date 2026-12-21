"use client";

import { useState, useCallback, useRef } from "react";
import { X, CreditCard, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import * as StellarSdk from "@stellar/stellar-sdk";
import { signTransaction } from "@stellar/freighter-api";
import {
  requestSep10Challenge,
  validateChallenge,
  submitSignedChallenge,
  initiateSep24Deposit,
  pollTransactionUntilDone,
  statusToSpanish,
  type Sep24TransactionStatus,
} from "@/lib/sep24";

const MXN_PER_USDC = 19;
const SEP24_ASSET_CODE = process.env.NEXT_PUBLIC_SEP24_ASSET_CODE || "USDC";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  /** Called when deposit completes — caller should refresh balance */
  onSuccess: () => void;
};

type FlowState =
  | "idle"
  | "auth"
  | "initiating"
  | "waiting_interactive"
  | "polling"
  | "completed"
  | "error";

export default function RecargarSaldoModal({
  isOpen,
  onClose,
  userEmail,
  onSuccess,
}: Props) {
  const [monto, setMonto] = useState(200);
  const [flowState, setFlowState] = useState<FlowState>("idle");
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const cancelledRef = useRef(false);

  const reset = useCallback(() => {
    setFlowState("idle");
    setStatusMsg("");
    setError(null);
    cancelledRef.current = false;
  }, []);

  const handleClose = useCallback(() => {
    cancelledRef.current = true;
    reset();
    onClose();
  }, [onClose, reset]);

  const handleRecargar = useCallback(async () => {
    setError(null);
    setFlowState("auth");
    setStatusMsg("Obteniendo tu dirección de Stellar...");

    try {
      // 1. Get user's stellarPublicKey
      const meRes = await fetch(`/api/user/me?email=${encodeURIComponent(userEmail)}`);
      const me = await meRes.json();
      const publicKey: string | null = me.stellarPublicKey;
      if (!publicKey) {
        throw new Error(
          "No tienes una billetera Stellar vinculada. Conecta tu billetera primero."
        );
      }

      // 2. SEP-10 challenge
      setStatusMsg("Solicitando desafío de autenticación...");
      const challenge = await requestSep10Challenge(publicKey);
      validateChallenge(challenge.transaction, challenge.network_passphrase, publicKey);

      // 3. Sign with Freighter
      setStatusMsg("Firma el desafío en Freighter...");
      const tx = StellarSdk.TransactionBuilder.fromXDR(
        challenge.transaction,
        challenge.network_passphrase
      ) as StellarSdk.Transaction;
      const signResult = await signTransaction(tx.toXDR(), {
        networkPassphrase: challenge.network_passphrase,
      });
      if (signResult.error || !signResult.signedTxXdr) {
        throw new Error(
          signResult.error || "No se pudo firmar el desafío en Freighter."
        );
      }

      // 4. Submit → JWT
      setFlowState("initiating");
      setStatusMsg("Autenticando con el ancla...");
      const jwt = await submitSignedChallenge(signResult.signedTxXdr);

      // 5. Initiate SEP-24 deposit
      setStatusMsg("Iniciando depósito...");
      const deposit = await initiateSep24Deposit(jwt, publicKey, monto, SEP24_ASSET_CODE);

      // 6. Open interactive URL
      window.open(deposit.url, "_blank", "noopener,noreferrer");
      setFlowState("waiting_interactive");
      setStatusMsg(
        "Se abrió una ventana del ancla. Completa el formulario y luego vuelve aquí."
      );

      // 7. Poll status
      setFlowState("polling");
      const finalTx: Sep24TransactionStatus = await pollTransactionUntilDone(
        jwt,
        deposit.id,
        (tx) => {
          if (!cancelledRef.current) {
            setStatusMsg(statusToSpanish(tx.status));
          }
        }
      );

      if (cancelledRef.current) return;

      if (finalTx.status === "completed") {
        setFlowState("completed");
        setStatusMsg("¡Recarga exitosa! Tu saldo USDC se actualizó.");
        onSuccess();
      } else {
        setFlowState("error");
        setError(
          `El depósito terminó con estado: ${finalTx.status}. ${statusToSpanish(finalTx.status)}`
        );
      }
    } catch (err) {
      if (cancelledRef.current) return;
      setFlowState("error");
      setError(err instanceof Error ? err.message : "Error inesperado.");
    }
  }, [userEmail, monto, onSuccess]);

  if (!isOpen) return null;

  const isLoading =
    flowState === "auth" ||
    flowState === "initiating" ||
    flowState === "waiting_interactive" ||
    flowState === "polling";

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3
            className="text-lg font-semibold text-[#3E2723]"
            style={{ fontFamily: "var(--font-playfair)" }}
          >
            Recargar saldo
          </h3>
          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-[#FAF8F5] flex items-center justify-center hover:bg-[#EFEBE9] transition-colors"
          >
            <X className="w-4 h-4 text-[#6D4C41]" />
          </button>
        </div>

        {/* Amount selection — only when idle */}
        {flowState === "idle" && (
          <>
            <div>
              <p className="text-xs text-[#A1887F] mb-3">Selecciona el monto a recargar:</p>
              <div className="grid grid-cols-4 gap-2">
                {[100, 200, 500, 1000].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMonto(m)}
                    className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${
                      monto === m
                        ? "border-[#8D6E63] bg-[#EFEBE9] text-[#3E2723]"
                        : "border-[#D7CCC8] text-[#6D4C41] hover:border-[#8D6E63]"
                    }`}
                  >
                    ${m}
                  </button>
                ))}
              </div>
              <p className="text-xs text-[#A1887F] mt-2">
                Recibirás aproximadamente {(monto / MXN_PER_USDC).toFixed(2)} USDC
              </p>
            </div>

            <button
              onClick={handleRecargar}
              className="w-full py-3.5 rounded-2xl text-sm font-semibold transition-all bg-[#8D6E63] text-white hover:bg-[#6D4C41] flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              Recargar ${monto} MXN
            </button>
          </>
        )}

        {/* Loading / status */}
        {isLoading && (
          <div className="flex flex-col items-center gap-3 py-4">
            <Loader2 className="w-8 h-8 text-[#8D6E63] animate-spin" />
            <p className="text-sm text-[#6D4C41] text-center">{statusMsg}</p>
          </div>
        )}

        {/* Completed */}
        {flowState === "completed" && (
          <div className="flex flex-col items-center gap-3 py-4">
            <CheckCircle2 className="w-10 h-10 text-green-600" />
            <p className="text-sm font-semibold text-[#3E2723] text-center">
              {statusMsg}
            </p>
            <button
              onClick={handleClose}
              className="w-full py-3 rounded-2xl text-sm font-semibold bg-[#8D6E63] text-white hover:bg-[#6D4C41]"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Error */}
        {flowState === "error" && (
          <div className="flex flex-col gap-3 py-2">
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-3">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-700">{error}</p>
            </div>
            <button
              onClick={reset}
              className="w-full py-3 rounded-2xl text-sm font-semibold bg-[#8D6E63] text-white hover:bg-[#6D4C41]"
            >
              Intentar de nuevo
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
