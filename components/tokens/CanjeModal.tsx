"use client";
import { Check, X } from "lucide-react";
import type { Canje, ModalState } from "@/components/tokens/types";
import {
  CloseAndShopButtons,
  CopyCodeButton,
  SummaryRow,
  primaryBtn,
  secondaryBtn,
} from "@/components/tokens/CanjeModalParts";

type CanjeModalProps = {
  modalState: ModalState;
  canje: Canje;
  puntos: number;
  codigoGenerado: string;
  codigoActivo: string;
  copiado: boolean;
  errorCanje: string;
  onClose: () => void;
  onConfirm: () => void;
  onRetry: () => void;
  onCopy: (code: string) => void;
};

export function CanjeModal({
  modalState, canje, puntos, codigoGenerado, codigoActivo, copiado, errorCanje,
  onClose, onConfirm, onRetry, onCopy,
}: CanjeModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-white rounded-3xl w-full max-w-sm p-6 space-y-5">

        {/* Encabezado */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-[#3E2723]"
            style={{ fontFamily: "var(--font-playfair)" }}>
            {modalState === "success" ? "¡Descuento canjeado!" :
             modalState === "ya_activo" ? "Descuento activo" :
             "Confirmar canje"}
          </h3>
          {modalState !== "loading" && (
            <button onClick={onClose}
              className="w-8 h-8 rounded-full bg-[#FAF8F5] flex items-center justify-center hover:bg-[#EFEBE9] transition-colors">
              <X className="w-4 h-4 text-[#6D4C41]" />
            </button>
          )}
        </div>

        {/* Estado: confirmando */}
        {modalState === "confirming" && (
          <>
            <div className="bg-[#FAF8F5] rounded-2xl p-4 space-y-3">
              <SummaryRow label="Descuento" value={canje.titulo}
                valueClass="text-sm font-semibold text-[#3E2723]" />
              <SummaryRow label="Costo" value={<>-{canje.tokens} pts</>}
                valueClass="text-sm font-bold text-[#8D6E63]" />
              <SummaryRow label="Balance restante" value={<>{puntos - canje.tokens} pts</>}
                valueClass="text-sm font-bold text-[#3E2723]" divided />
            </div>
            <p className="text-xs text-[#A1887F] text-center">
              Válido por 30 días · Un código por tipo de descuento
            </p>
            <div className="flex gap-3">
              <button onClick={onClose} className={secondaryBtn}>
                Cancelar
              </button>
              <button onClick={onConfirm} className={primaryBtn}>
                Confirmar canje
              </button>
            </div>
          </>
        )}

        {/* Estado: cargando */}
        {modalState === "loading" && (
          <div className="py-8 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-2 border-[#8D6E63] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-[#A1887F]">Generando tu codigo...</p>
          </div>
        )}

        {/* Estado: éxito */}
        {modalState === "success" && (
          <>
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <p className="text-sm text-[#6D4C41]">{canje.titulo}</p>
            </div>

            <div className="bg-[#FAF8F5] rounded-2xl p-4 text-center space-y-2">
              <p className="text-xs text-[#A1887F]">Tu código de descuento</p>
              <p className="text-2xl font-bold text-[#3E2723] font-mono tracking-widest">
                {codigoGenerado}
              </p>
              <p className="text-xs text-[#A1887F]">Válido por 30 días</p>
            </div>

            <CopyCodeButton copiado={copiado} onCopy={() => onCopy(codigoGenerado)} />
            <CloseAndShopButtons onClose={onClose} shopLabel="Usar en tienda" />
          </>
        )}

        {/* Estado: ya activo */}
        {modalState === "ya_activo" && (
          <>
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
              <p className="text-sm font-semibold text-amber-700">Ya tienes este descuento activo</p>
              <p className="text-xs text-amber-600">Usa este código en el checkout antes de canjear uno nuevo:</p>
              <p className="text-lg font-bold text-[#3E2723] font-mono tracking-widest text-center py-1">
                {codigoActivo}
              </p>
            </div>

            <CopyCodeButton copiado={copiado} onCopy={() => onCopy(codigoActivo)} />
            <CloseAndShopButtons onClose={onClose} shopLabel="Ir a tienda" />
          </>
        )}

        {/* Estado: error */}
        {modalState === "error" && (
          <>
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
              <p className="text-sm font-semibold text-red-700">No se pudo completar el canje</p>
              <p className="text-xs text-red-600 mt-1">{errorCanje}</p>
            </div>
            <div className="flex gap-3">
              <button onClick={onClose} className={secondaryBtn}>
                Cancelar
              </button>
              <button onClick={onRetry} className={primaryBtn}>
                Intentar de nuevo
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}
