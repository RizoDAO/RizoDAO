import type { TxHistorial } from "@/components/tokens/types";

function formatFecha(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function HistorialTab({ historial }: { historial: TxHistorial[] | undefined }) {
  if (!historial || historial.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#D7CCC8] p-12 text-center">
        <span className="text-4xl mb-4 block">🪙</span>
        <p className="text-sm font-semibold text-[#3E2723]">Sin actividad aun</p>
        <p className="text-xs text-[#A1887F] mt-1">Participa en la comunidad para ganar puntos</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-[#D7CCC8] overflow-hidden">
      {historial.map((item, i) => {
        const esGanado = item.amount > 0;
        return (
          <div key={item.id}
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: i < historial.length - 1 ? "1px solid #FAF8F5" : "none" }}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: esGanado ? "#E1F5EE" : "#FBEAF2" }}>
                <span className="text-xs font-bold"
                  style={{ color: esGanado ? "#0F6E56" : "#993556" }}>
                  {esGanado ? "+" : "-"}
                </span>
              </div>
              <div>
                <p className="text-sm text-[#3E2723]">{item.reason}</p>
                <p className="text-xs text-[#A1887F]">{formatFecha(item.createdAt)}</p>
              </div>
            </div>
            <span className="text-sm font-bold"
              style={{ color: esGanado ? "#0F6E56" : "#8D6E63" }}>
              {esGanado ? "+" : ""}{item.amount} pts
            </span>
          </div>
        );
      })}
    </div>
  );
}
