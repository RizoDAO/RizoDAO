import Link from "next/link";
import { Copy, Check } from "lucide-react";

export const secondaryBtn =
  "flex-1 py-3 rounded-2xl text-sm font-semibold border-2 border-[#D7CCC8] text-[#6D4C41] hover:border-[#8D6E63] transition-colors";
export const primaryBtn =
  "flex-1 py-3 rounded-2xl text-sm font-semibold bg-[#8D6E63] text-white hover:bg-[#6D4C41] transition-colors";

export function CopyCodeButton({ copiado, onCopy }: { copiado: boolean; onCopy: () => void }) {
  return (
    <button
      onClick={onCopy}
      className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold border-2 border-[#8D6E63] text-[#8D6E63] hover:bg-[#EFEBE9] transition-colors"
    >
      {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      {copiado ? "¡Copiado!" : "Copiar código"}
    </button>
  );
}

export function CloseAndShopButtons({ onClose, shopLabel }: { onClose: () => void; shopLabel: string }) {
  return (
    <div className="flex gap-3">
      <button onClick={onClose} className={secondaryBtn}>
        Cerrar
      </button>
      <Link href="/tienda" className={`${primaryBtn} text-center`}>
        {shopLabel}
      </Link>
    </div>
  );
}

type SummaryRowProps = { label: string; value: React.ReactNode; valueClass: string; divided?: boolean };

export function SummaryRow({ label, value, valueClass, divided = false }: SummaryRowProps) {
  return (
    <div className={divided ? "flex items-center justify-between border-t border-[#D7CCC8] pt-3" : "flex items-center justify-between"}>
      <span className="text-sm text-[#A1887F]">{label}</span>
      <span className={valueClass}>{value}</span>
    </div>
  );
}
