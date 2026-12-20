import type { FormEvent } from "react";

const inputClass =
  "w-full bg-[#FAF8F5] border border-[#D7CCC8] rounded-xl px-3 py-2 text-sm text-[#3E2723] focus:outline-none focus:border-[#8D6E63] transition-colors";

type EditProfileModalProps = {
  isStylist: boolean;
  editName: string;
  editBio: string;
  editLatitude: string;
  editLongitude: string;
  editCargandoUbicacion: boolean;
  editError: string | null;
  guardando: boolean;
  setEditName: (value: string) => void;
  setEditBio: (value: string) => void;
  setEditLatitude: (value: string) => void;
  setEditLongitude: (value: string) => void;
  obtenerUbicacion: () => void;
  handleGuardar: (e: FormEvent) => void;
  onCancel: () => void;
};

export function EditProfileModal(props: EditProfileModalProps) {
  const {
    isStylist, editName, editBio, editLatitude, editLongitude, editCargandoUbicacion,
    editError, guardando, setEditName, setEditBio, setEditLatitude, setEditLongitude,
    obtenerUbicacion, handleGuardar, onCancel,
  } = props;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl p-6 border border-[#D7CCC8] max-w-md w-full shadow-lg">
        <h2 className="text-xl font-bold text-[#3E2723] mb-4" style={{ fontFamily: "var(--font-playfair)" }}>
          Editar Perfil
        </h2>
        <form onSubmit={handleGuardar} className="flex flex-col gap-4">
          {editError && (
            <p className="text-xs text-red-600 bg-red-50 p-2.5 rounded-xl border border-red-200">
              {editError}
            </p>
          )}

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-[#6D4C41]">Nombre</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className={inputClass}
              required
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-[#6D4C41]">Biografía</label>
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              rows={3}
              className="w-full bg-[#FAF8F5] border border-[#D7CCC8] rounded-xl px-3 py-2 text-sm text-[#3E2723] focus:outline-none focus:border-[#8D6E63] resize-none transition-colors"
            />
          </div>

          {isStylist && (
            <div className="border-t border-[#EFEBE9] pt-4 mt-1 flex flex-col gap-3">
              <p className="text-xs font-bold text-[#3E2723]">Ubicación del Estilista</p>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#6D4C41]">Latitud</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. 19.4326"
                    value={editLatitude}
                    onChange={(e) => setEditLatitude(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-[#6D4C41]">Longitud</label>
                  <input
                    type="number"
                    step="any"
                    placeholder="e.g. -99.1332"
                    value={editLongitude}
                    onChange={(e) => setEditLongitude(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={obtenerUbicacion}
                disabled={editCargandoUbicacion}
                className="w-full bg-[#FAF8F5] border border-[#D7CCC8] text-[#8D6E63] py-2 rounded-xl text-xs font-medium hover:bg-[#EFEBE9] transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {editCargandoUbicacion ? (
                  <span className="w-3.5 h-3.5 border-2 border-[#8D6E63] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>📍</span>
                )}
                Usar mi ubicación actual
              </button>
            </div>
          )}

          <div className="flex gap-2 justify-end mt-4 border-t border-[#EFEBE9] pt-4">
            <button
              type="button"
              onClick={onCancel}
              disabled={guardando}
              className="px-4 py-2 border border-[#D7CCC8] text-xs text-[#6D4C41] rounded-full hover:bg-[#FAF8F5] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando || !editName.trim()}
              className="px-5 py-2 bg-[#8D6E63] text-white text-xs font-medium rounded-full hover:bg-[#6D4C41] transition-colors disabled:opacity-50"
            >
              {guardando ? "Guardando..." : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
