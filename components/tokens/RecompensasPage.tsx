"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useAccesly } from "accesly";
import Link from "next/link";
import { useRewards } from "@/hooks/useRewards";
import { useCanje } from "@/hooks/useCanje";
import { TabBar, type TabItem } from "@/components/ui/TabBar";
import { BalanceHeader } from "@/components/tokens/BalanceHeader";
import { HistorialTab } from "@/components/tokens/HistorialTab";
import { GanarTab } from "@/components/tokens/GanarTab";
import { CanjearTab } from "@/components/tokens/CanjearTab";
import { CanjeModal } from "@/components/tokens/CanjeModal";
import { StellarBadge } from "@/components/tokens/StellarBadge";

type RewardsTab = "historial" | "ganar" | "canjear";

const TABS: TabItem<RewardsTab>[] = [
  { id: "historial", label: "Historial" },
  { id: "ganar",     label: "Como ganar" },
  { id: "canjear",   label: "Canjear" },
];

const META = 500;

export default function RecompensasPage() {
  const { data: session } = useSession();
  const { wallet } = useAccesly();
  const [tab, setTab] = useState<RewardsTab>("historial");

  const userEmail = session?.user?.email || wallet?.email;
  const { data, cargando, refetch } = useRewards(userEmail);
  const canje = useCanje(userEmail, refetch);
  const puntos = data?.tokens ?? 0;

  if (!userEmail) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <p className="text-[#A1887F] text-sm mb-4">Inicia sesion para ver tus puntos RIZO</p>
        <Link href="/login"
          className="bg-[#8D6E63] text-white px-6 py-2.5 rounded-full text-sm font-medium hover:bg-[#6D4C41] transition-colors">
          Iniciar sesion
        </Link>
      </div>
    );
  }

  if (cargando) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <div className="w-8 h-8 border-2 border-[#8D6E63] border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <BalanceHeader puntos={puntos} meta={META} data={data} />

      <TabBar tabs={TABS} active={tab} onChange={setTab} />

      {tab === "historial" && <HistorialTab historial={data?.historial} />}
      {tab === "ganar" && <GanarTab />}
      {tab === "canjear" && <CanjearTab puntos={puntos} onSelect={canje.abrirModal} />}

      <StellarBadge />

      {canje.modalState !== "idle" && canje.canjeSeleccionado && (
        <CanjeModal
          modalState={canje.modalState}
          canje={canje.canjeSeleccionado}
          puntos={puntos}
          codigoGenerado={canje.codigoGenerado}
          codigoActivo={canje.codigoActivo}
          copiado={canje.copiado}
          errorCanje={canje.errorCanje}
          onClose={canje.cerrarModal}
          onConfirm={canje.handleCanjear}
          onRetry={canje.reintentar}
          onCopy={canje.copiarCodigo}
        />
      )}
    </div>
  );
}
