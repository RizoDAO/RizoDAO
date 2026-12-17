import { AlertCircle, CreditCard, ShoppingBag } from "lucide-react";

type CheckoutActionsProps = {
  estaLogueado: boolean;
  pagando: boolean;
  tienesSaldo: boolean;
  errorPago: string | null;
  onLogin: () => void;
  onPay: () => void;
  onTopUp: () => void;
};

export function CheckoutActions({
  estaLogueado, pagando, tienesSaldo, errorPago, onLogin, onPay, onTopUp,
}: CheckoutActionsProps) {
  return (
    <>
      {/* Error de pago */}
      {errorPago && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-xl p-4">
          <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-red-700">{errorPago}</p>
        </div>
      )}

      {/* Botón principal */}
      {!estaLogueado ? (
        <button
          onClick={onLogin}
          className="w-full flex items-center justify-center gap-2 bg-[#8D6E63] text-white py-4 rounded-2xl text-base font-semibold hover:bg-[#6D4C41] transition-colors"
        >
          Inicia sesion para comprar
        </button>
      ) : (
        <>
          <button
            onClick={onPay}
            disabled={pagando || !tienesSaldo}
            className="w-full flex items-center justify-center gap-2 bg-[#8D6E63] text-white py-4 rounded-2xl text-base font-semibold hover:bg-[#6D4C41] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {pagando ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Procesando...
              </>
            ) : (
              <>
                <ShoppingBag className="w-5 h-5" />
                Confirmar compra
              </>
            )}
          </button>

          {!tienesSaldo && (
            <button
              onClick={onTopUp}
              className="w-full flex items-center justify-center gap-2 border-2 border-[#8D6E63] text-[#8D6E63] py-4 rounded-2xl text-base font-semibold hover:bg-[#EFEBE9] transition-colors"
            >
              <CreditCard className="w-5 h-5" />
              Recargar saldo
            </button>
          )}
        </>
      )}

      <p className="text-xs text-center text-[#A1887F]">
        Pago seguro e instantaneo · Sin comisiones adicionales
      </p>
    </>
  );
}
