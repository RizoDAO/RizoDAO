import { AlertCircle, Wallet } from "lucide-react";

type PaymentMethodCardProps = {
  saldoMXN: number;
  tienesSaldo: boolean;
  precioConDescuento: number;
  onTopUp: () => void;
};

export function PaymentMethodCard({ saldoMXN, tienesSaldo, precioConDescuento, onTopUp }: PaymentMethodCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-[#D7CCC8] p-5 space-y-4">
      <h3
        className="text-sm font-semibold text-[#3E2723]"
        style={{ fontFamily: "var(--font-playfair)" }}
      >
        Metodo de pago
      </h3>

      {/* Saldo RIZO */}
      <div className={`flex items-center justify-between p-4 rounded-xl border-2 ${
        tienesSaldo ? "border-[#8D6E63] bg-[#EFEBE9]" : "border-[#D7CCC8] bg-[#FAF8F5]"
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#8D6E63] flex items-center justify-center">
            <Wallet className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#3E2723]">Saldo RIZO</p>
            <p className={`text-xs mt-0.5 font-medium ${tienesSaldo ? "text-green-600" : "text-[#A1887F]"}`}>
              Disponible: ${saldoMXN.toLocaleString("es-MX")} MXN
            </p>
          </div>
        </div>
        {!tienesSaldo && (
          <button
            onClick={onTopUp}
            className="text-xs font-semibold text-[#8D6E63] bg-[#EFEBE9] px-3 py-1.5 rounded-full hover:bg-[#D7CCC8] transition-colors"
          >
            Recargar
          </button>
        )}
      </div>

      {!tienesSaldo && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
          <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-xs font-semibold text-amber-700">Saldo insuficiente</p>
            <p className="text-xs text-amber-600 mt-0.5">
              Necesitas ${precioConDescuento} MXN. Recarga tu saldo para continuar.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
