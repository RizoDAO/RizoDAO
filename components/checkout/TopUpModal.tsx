import { X } from "lucide-react";

const MONTOS = [100, 200, 500, 1000];

const METODOS = [
  { icono: "💳", nombre: "Tarjeta Visa / Mastercard" },
  { icono: "🏪", nombre: "OXXO Pay" },
  { icono: "🏦", nombre: "Transferencia SPEI" },
];

type TopUpModalProps = {
  montoRecarga: number;
  recargado: boolean;
  onSelectMonto: (monto: number) => void;
  onSimular: () => void;
  onClose: () => void;
};

export function TopUpModal({ montoRecarga, recargado, onSelectMonto, onSimular, onClose }: TopUpModalProps) {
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
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FAF8F5] flex items-center justify-center hover:bg-[#EFEBE9] transition-colors"
          >
            <X className="w-4 h-4 text-[#6D4C41]" />
          </button>
        </div>

        {/* Montos predefinidos */}
        <div>
          <p className="text-xs text-[#A1887F] mb-3">Selecciona el monto a recargar:</p>
          <div className="grid grid-cols-4 gap-2">
            {MONTOS.map((monto) => (
              <button
                key={monto}
                onClick={() => onSelectMonto(monto)}
                className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${
                  montoRecarga === monto
                    ? "border-[#8D6E63] bg-[#EFEBE9] text-[#3E2723]"
                    : "border-[#D7CCC8] text-[#6D4C41] hover:border-[#8D6E63]"
                }`}
              >
                ${monto}
              </button>
            ))}
          </div>
        </div>

        {/* Métodos de pago */}
        <div className="space-y-2">
          <p className="text-xs text-[#A1887F] mb-2">Metodo de pago:</p>

          {METODOS.map((metodo) => (
            <div
              key={metodo.nombre}
              className="flex items-center justify-between p-3 rounded-xl border border-[#D7CCC8] bg-[#FAF8F5]"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-lg">{metodo.icono}</span>
                <span className="text-sm text-[#6D4C41]">{metodo.nombre}</span>
              </div>
              <span className="text-xs font-medium text-[#A1887F] bg-[#EFEBE9] px-2 py-0.5 rounded-full">
                Proximamente
              </span>
            </div>
          ))}
        </div>

        {/* Simular recarga */}
        <button
          onClick={onSimular}
          disabled={recargado}
          className="w-full py-3.5 rounded-2xl text-sm font-semibold transition-all bg-[#8D6E63] text-white hover:bg-[#6D4C41] disabled:opacity-70"
        >
          {recargado
            ? `✓ Saldo agregado: +$${montoRecarga} MXN`
            : `Simular recarga de $${montoRecarga} MXN`}
        </button>

        <p className="text-xs text-center text-[#A1887F]">
          Tu saldo estara disponible en segundos
        </p>
      </div>
    </div>
  );
}
