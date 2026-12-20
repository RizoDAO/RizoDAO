type TotalBreakdownProps = {
  subtotal: number;
  precioConDescuento: number;
  descuentoEfectivo: number;
  fuenteDescuento: string;
};

export function TotalBreakdown({ subtotal, precioConDescuento, descuentoEfectivo, fuenteDescuento }: TotalBreakdownProps) {
  return (
    <div className="bg-white rounded-2xl border border-[#D7CCC8] p-5">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-[#A1887F]">Subtotal</span>
          <span className="text-sm font-medium text-[#3E2723]">${subtotal} MXN</span>
        </div>
        {descuentoEfectivo > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-green-700 font-medium">
              {fuenteDescuento} ({descuentoEfectivo}%)
            </span>
            <span className="text-sm font-medium text-green-600">
              -${subtotal - precioConDescuento} MXN
            </span>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-sm text-[#A1887F]">Comision</span>
          <span className="text-sm font-medium text-green-600">$0.00</span>
        </div>
        <div className="border-t border-[#EFEBE9] pt-3 flex items-center justify-between">
          <span className="font-semibold text-[#3E2723]">Total</span>
          <div className="text-right">
            {descuentoEfectivo > 0 && (
              <p className="text-xs text-[#A1887F] line-through">${subtotal} MXN</p>
            )}
            <span
              className="text-xl font-bold text-[#8D6E63]"
              style={{ fontFamily: "var(--font-playfair)" }}
            >
              ${precioConDescuento} MXN
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
