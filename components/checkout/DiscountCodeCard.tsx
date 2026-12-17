import type { CodigoAplicado } from "@/hooks/useDiscountCode";

type DiscountCodeCardProps = {
  codigoInput: string;
  codigoAplicado: CodigoAplicado | null;
  validandoCodigo: boolean;
  errorCodigo: string | null;
  onInputChange: (value: string) => void;
  onApply: () => void;
  onRemove: () => void;
};

export function DiscountCodeCard({
  codigoInput, codigoAplicado, validandoCodigo, errorCodigo,
  onInputChange, onApply, onRemove,
}: DiscountCodeCardProps) {
  return (
    <div className="bg-white rounded-2xl border border-[#D7CCC8] p-5 space-y-3">
      <h3
        className="text-sm font-semibold text-[#3E2723]"
        style={{ fontFamily: "var(--font-playfair)" }}
      >
        Código de descuento
      </h3>

      {codigoAplicado ? (
        <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl px-4 py-3">
          <div>
            <p className="text-sm font-semibold text-green-700">
              {codigoAplicado.discount}% aplicado
            </p>
            <p className="text-xs text-green-600 font-mono">{codigoAplicado.code}</p>
          </div>
          <button
            onClick={onRemove}
            className="text-xs text-[#A1887F] hover:text-[#6D4C41] underline"
          >
            Quitar
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={codigoInput}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && onApply()}
            placeholder="RIZO-XXXXXX"
            className="flex-1 border border-[#D7CCC8] rounded-xl px-4 py-2.5 text-sm font-mono text-[#3E2723] placeholder-[#D7CCC8] focus:outline-none focus:border-[#8D6E63] bg-[#FAF8F5]"
          />
          <button
            onClick={onApply}
            disabled={!codigoInput.trim() || validandoCodigo}
            className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#8D6E63] text-white hover:bg-[#6D4C41] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {validandoCodigo ? "..." : "Aplicar"}
          </button>
        </div>
      )}

      {errorCodigo && (
        <p className="text-xs text-red-600">{errorCodigo}</p>
      )}
    </div>
  );
}
