import Link from "next/link";
import type { UserProfile } from "@/components/profile/types";

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  RIZADA: { label: "Rizada", color: "bg-[#FBEAF2] text-[#993556]" },
  MARCA:  { label: "Marca",  color: "bg-[#EEEDFE] text-[#5B4DE8]" },
  ESTILISTA: { label: "Estilista", color: "bg-[#E1F5EE] text-[#0F6E56]" },
};

type ProfileInfoProps = {
  perfil: UserProfile | null;
  username: string;
  isOwnProfile: boolean;
  saldoUSDC?: number;
  onRecargar?: () => void;
};

export function ProfileInfo({ perfil, username, isOwnProfile, saldoUSDC, onRecargar }: ProfileInfoProps) {
  const roleInfo = ROLE_LABELS[perfil?.role ?? "RIZADA"] ?? ROLE_LABELS.RIZADA;

  return (
    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-[#3E2723]"
          style={{ fontFamily: "var(--font-playfair)" }}>
          {perfil?.name || username}
        </h1>
        <p className="text-sm text-[#A1887F]">@{username}</p>
        {perfil?.bio && (
          <p className="text-sm text-[#6D4C41] mt-2 max-w-md">{perfil.bio}</p>
        )}
        {!perfil?.bio && (
          <p className="text-sm text-[#BCAAA4] mt-2 italic">Sin biografia aun</p>
        )}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleInfo.color}`}>
            {roleInfo.label}
          </span>
          {perfil?.hairType && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#FAF8F5] text-[#6D4C41]">
              Tipo {perfil.hairType.toUpperCase()}
            </span>
          )}
          {perfil?.role === "ESTILISTA" && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#FAF8F5] text-[#6D4C41]">
              📍 {perfil.latitude !== null && perfil.longitude !== null
                ? `${perfil.latitude.toFixed(4)}, ${perfil.longitude.toFixed(4)}`
                : "Sin ubicación"}
            </span>
          )}
        </div>
      </div>

      {/* Tokens */}
      {isOwnProfile && (
        <div className="bg-white rounded-2xl border border-[#D7CCC8] px-6 py-4 flex flex-col items-center min-w-32">
          <p className="text-xs text-[#A1887F] mb-1">Mis tokens</p>
          <span className="text-3xl font-bold text-[#8D6E63]"
            style={{ fontFamily: "var(--font-playfair)" }}>
            {perfil?.tokens ?? 0}
          </span>
          <span className="text-xs text-[#A1887F]">RIZO tokens</span>
          <Link href="/recompensas"
            className="mt-2 text-xs text-[#8D6E63] hover:underline">
            Ver recompensas
          </Link>

          {/* USDC balance + Recargar saldo */}
          {typeof saldoUSDC === "number" && onRecargar && (
            <div className="mt-3 pt-3 border-t border-[#EFEBE9] w-full text-center">
              <p className="text-xs text-[#A1887F] mb-1">Saldo USDC</p>
              <span className="text-lg font-bold text-[#3E2723]">
                {saldoUSDC.toFixed(2)}
              </span>
              <button
                onClick={onRecargar}
                className="mt-2 w-full flex items-center justify-center gap-1.5 bg-[#8D6E63] text-white px-3 py-2 rounded-full text-xs font-semibold hover:bg-[#6D4C41] transition-colors"
              >
                Recargar saldo
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
