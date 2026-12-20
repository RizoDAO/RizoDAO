import type { Canje } from "@/components/tokens/types";

const canjes: Canje[] = [
  { titulo: "Descuento 5%",  tokens: 100, desc: "En cualquier producto de la tienda",         type: "DESCUENTO_5",  discount: 5  },
  { titulo: "Descuento 10%", tokens: 200, desc: "En productos seleccionados",                 type: "DESCUENTO_10", discount: 10 },
  { titulo: "Descuento 20%", tokens: 400, desc: "En tu proxima cita con estilista",           type: "DESCUENTO_20", discount: 20 },
];

type CanjearTabProps = {
  puntos: number;
  onSelect: (canje: Canje) => void;
};

export function CanjearTab({ puntos, onSelect }: CanjearTabProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {canjes.map((canje) => {
        const puedesCanjear = puntos >= canje.tokens;
        return (
          <div key={canje.titulo}
            className="bg-white rounded-2xl border border-[#D7CCC8] p-6 flex flex-col gap-3">
            <div className="flex items-start justify-between">
              <h3 className="text-lg font-bold text-[#3E2723]"
                style={{ fontFamily: "var(--font-playfair)" }}>
                {canje.titulo}
              </h3>
              <span className="text-sm font-bold text-[#8D6E63] bg-[#EFEBE9] px-3 py-1 rounded-full">
                {canje.tokens} pts
              </span>
            </div>
            <p className="text-xs text-[#A1887F]">{canje.desc}</p>
            <button
              onClick={() => puedesCanjear && onSelect(canje)}
              disabled={!puedesCanjear}
              className="w-full py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={{
                backgroundColor: puedesCanjear ? "#8D6E63" : "#FAF8F5",
                color: puedesCanjear ? "white" : "#BCAAA4",
                cursor: puedesCanjear ? "pointer" : "not-allowed",
              }}>
              {puedesCanjear ? "Canjear ahora" : `Faltan ${canje.tokens - puntos} puntos`}
            </button>
          </div>
        );
      })}
    </div>
  );
}
