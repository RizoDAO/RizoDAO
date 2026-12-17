import type { RewardsData } from "@/components/tokens/types";

type BalanceHeaderProps = {
  puntos: number;
  meta: number;
  data: RewardsData | null;
};

export function BalanceHeader({ puntos, meta, data }: BalanceHeaderProps) {
  const porcentaje = Math.min((puntos / meta) * 100, 100);

  return (
    <div className="bg-white rounded-3xl p-8 border border-[#D7CCC8] mb-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <p className="text-xs font-semibold text-[#A1887F] uppercase tracking-wider mb-1">Mis puntos RIZO</p>
          <div className="flex items-end gap-3">
            <span className="text-6xl font-bold text-[#8D6E63]"
              style={{ fontFamily: "var(--font-playfair)" }}>
              {puntos}
            </span>
            <span className="text-sm text-[#A1887F] mb-2">puntos</span>
          </div>
          <p className="text-xs text-[#A1887F] mt-2">
            {puntos >= meta
              ? <span className="text-[#0F6E56] font-semibold">¡Ya alcanzaste el nivel Pro! 🎉</span>
              : <>Te faltan <span className="text-[#8D6E63] font-semibold">{meta - puntos} puntos</span> para tu proximo descuento</>
            }
          </p>
        </div>

        <div className="w-full md:w-64">
          <div className="flex justify-between text-xs text-[#A1887F] mb-2">
            <span>Progreso al siguiente nivel</span>
            <span>{puntos}/{meta}</span>
          </div>
          <div className="h-3 rounded-full bg-[#FAF8F5] overflow-hidden">
            <div className="h-full rounded-full bg-[#8D6E63] transition-all"
              style={{ width: `${porcentaje}%` }} />
          </div>
          <div className="flex justify-between text-xs mt-2">
            <span className="text-[#8D6E63] font-medium">Nivel Rizo</span>
            <span className="text-[#A1887F]">Nivel Pro</span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-[#FAF8F5]">
        {[
          { label: "Puntos ganados",  valor: data?.totalGanado ?? 0 },
          { label: "Puntos gastados", valor: data?.totalGastado ?? 0 },
          { label: "Actividades",     valor: data?.historial?.length ?? 0 },
        ].map((stat) => (
          <div key={stat.label} className="text-center">
            <p className="text-xl font-bold text-[#3E2723]"
              style={{ fontFamily: "var(--font-playfair)" }}>
              {stat.valor}
            </p>
            <p className="text-xs text-[#A1887F] mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
