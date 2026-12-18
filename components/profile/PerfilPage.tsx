"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useAccesly } from "accesly";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { useProfileEditor } from "@/hooks/useProfileEditor";
import { TabBar, type TabItem } from "@/components/ui/TabBar";
import { ProfileCover } from "@/components/profile/ProfileCover";
import { ProfileInfo } from "@/components/profile/ProfileInfo";
import { ProfileStats } from "@/components/profile/ProfileStats";
import { ProfileTabContent } from "@/components/profile/ProfileTabContent";
import { EditProfileModal } from "@/components/profile/EditProfileModal";
import type { ProfileTab } from "@/components/profile/types";
import RecargarSaldoModal from "@/components/wallet/RecargarSaldoModal";
import { useEffect } from "react";

export default function PerfilPage() {
  const { data: session } = useSession();
  const { wallet } = useAccesly();
  const [tab, setTab] = useState<ProfileTab>("publicaciones");
  const searchParams = useSearchParams();
  const [modalRecarga, setModalRecarga] = useState(false);
  const [saldoUSDC, setSaldoUSDC] = useState(0);

  const userEmail = session?.user?.email || wallet?.email;
  // Viewing someone else's profile via /perfil?usuario=<id>. Falls back to
  // the logged-in user's own profile when absent.
  const viewedUserId = searchParams.get("usuario");
  const isOwnProfile = !viewedUserId;

  const {
    perfil, setPerfil, cargando, following, followerCount, followingCount, onFollowChange,
  } = useProfile({ userEmail, viewedUserId, isOwnProfile });
  const editor = useProfileEditor(perfil, setPerfil);

  // Fetch USDC balance for own profile
  useEffect(() => {
    if (!isOwnProfile || !userEmail) return;
    fetch(`/api/user/balances?email=${encodeURIComponent(userEmail)}`)
      .then((r) => r.json())
      .then((data) => { if (typeof data.usdc === "number") setSaldoUSDC(data.usdc); })
      .catch(() => {});
  }, [isOwnProfile, userEmail]);

  const refrescarSaldo = async () => {
    if (!userEmail) return;
    try {
      const r = await fetch(`/api/user/balances?email=${encodeURIComponent(userEmail)}`);
      const data = await r.json();
      if (typeof data.usdc === "number") setSaldoUSDC(data.usdc);
    } catch {
      // ignore
    }
  };

  const userInicial = perfil?.name?.[0]?.toUpperCase() || userEmail?.[0]?.toUpperCase() || "?";
  const username = perfil?.email?.split("@")[0] || "";
  const tabs: TabItem<ProfileTab>[] = [
    { id: "publicaciones", label: "Publicaciones" },
    { id: "resenas", label: "Resenas" },
    { id: "guardados", label: "Guardados" },
    ...(perfil?.role === "ESTILISTA"
      ? [{ id: "credenciales" as const, label: "Credenciales" }]
      : []),
  ];

  if (isOwnProfile && !userEmail) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <p className="text-[#A1887F] text-sm mb-4">Inicia sesion para ver tu perfil</p>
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

  if (!isOwnProfile && !perfil) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <p className="text-[#A1887F] text-sm">No se encontro este perfil</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      <ProfileCover
        userInicial={userInicial}
        isOwnProfile={isOwnProfile}
        userEmail={userEmail}
        perfil={perfil}
        following={following}
        onEdit={editor.startEditing}
        onFollowChange={onFollowChange}
      />

      <ProfileInfo perfil={perfil} username={username} isOwnProfile={isOwnProfile} saldoUSDC={saldoUSDC} onRecargar={() => setModalRecarga(true)} />

      <ProfileStats
        posts={perfil?._count?.posts ?? 0}
        followers={followerCount}
        following={followingCount}
        reviews={perfil?._count?.reviews ?? 0}
      />

      <TabBar tabs={tabs} active={tab} onChange={setTab} />

      <ProfileTabContent tab={tab} perfil={perfil} />

      {editor.isEditing && (
        <EditProfileModal
          isStylist={perfil?.role === "ESTILISTA"}
          editName={editor.editName}
          editBio={editor.editBio}
          editLatitude={editor.editLatitude}
          editLongitude={editor.editLongitude}
          editCargandoUbicacion={editor.editCargandoUbicacion}
          editError={editor.editError}
          guardando={editor.guardando}
          setEditName={editor.setEditName}
          setEditBio={editor.setEditBio}
          setEditLatitude={editor.setEditLatitude}
          setEditLongitude={editor.setEditLongitude}
          obtenerUbicacion={editor.obtenerUbicacion}
          handleGuardar={editor.handleGuardar}
          onCancel={editor.cancelEditing}
        />
      )}

      {/* Modal Recargar Saldo (SEP-24) */}
      {isOwnProfile && userEmail && (
        <RecargarSaldoModal
          isOpen={modalRecarga}
          onClose={() => setModalRecarga(false)}
          userEmail={userEmail}
          onSuccess={refrescarSaldo}
        />
      )}
    </div>
  );
}
