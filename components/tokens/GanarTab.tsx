const acciones = [
  { icono: "📝", titulo: "Publica en la comunidad", tokens: 5,  desc: "Comparte fotos, tips o preguntas" },
  { icono: "💬", titulo: "Comenta publicaciones",   tokens: 2,  desc: "Interactua con otros rizados" },
  { icono: "⭐", titulo: "Escribe una resena",       tokens: 10, desc: "Califica un producto que hayas usado" },
  { icono: "👤", titulo: "Completa tu perfil",       tokens: 20, desc: "Agrega foto, bio y tipo de rizo" },
  { icono: "📅", titulo: "Agenda una cita",          tokens: 15, desc: "Visita a un estilista verificado" },
];

export function GanarTab() {
  return (
    <div className="flex flex-col gap-3">
      {acciones.map((accion) => (
        <div key={accion.titulo}
          className="bg-white rounded-2xl border border-[#D7CCC8] p-5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] flex items-center justify-center text-2xl">
              {accion.icono}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#3E2723]">{accion.titulo}</p>
              <p className="text-xs text-[#A1887F] mt-0.5">{accion.desc}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="text-lg font-bold text-[#8D6E63]"
              style={{ fontFamily: "var(--font-playfair)" }}>
              +{accion.tokens}
            </span>
            <span className="text-xs text-[#A1887F]">puntos</span>
          </div>
        </div>
      ))}
    </div>
  );
}
