import Link from "next/link";
import CredentialsTab from "@/components/profile/CredentialsTab";
import type { ProfileTab, UserProfile } from "@/components/profile/types";

function EmptyTab({ emoji, title, text, children }: {
  emoji: string;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <span className="text-4xl mb-4">{emoji}</span>
      <p className="text-sm font-semibold text-[#3E2723]">{title}</p>
      <p className="text-xs text-[#A1887F] mt-1">{text}</p>
      {children}
    </div>
  );
}

export function ProfileTabContent({ tab, perfil }: { tab: ProfileTab; perfil: UserProfile | null }) {
  switch (tab) {
    case "publicaciones":
      return (
        <EmptyTab emoji="✍️" title="Aun no has publicado nada" text="Comparte tu experiencia en la comunidad">
          <Link href="/comunidad"
            className="mt-4 bg-[#8D6E63] text-white px-5 py-2 rounded-full text-xs font-medium hover:bg-[#6D4C41] transition-colors">
            Ir a la comunidad
          </Link>
        </EmptyTab>
      );
    case "resenas":
      return <EmptyTab emoji="⭐" title="Aun no has escrito resenas" text="Califica un producto y gana 10 tokens" />;
    case "guardados":
      return <EmptyTab emoji="🔖" title="No tienes guardados aun" text="Guarda publicaciones y productos para verlos aqui" />;
    case "credenciales":
      // Credenciales SBT: estados distinguibles (rol, wallet y on-chain)
      if (perfil?.role !== "ESTILISTA") {
        return (
          <EmptyTab
            emoji="🎖️"
            title="Las credenciales SBT son exclusivas de estilistas"
            text="Cambia el rol de tu cuenta a ESTILISTA para obtener credenciales verificadas on-chain"
          />
        );
      }
      if (perfil?.stellarPublicKey) {
        return <CredentialsTab walletAddress={perfil.stellarPublicKey} />;
      }
      return (
        <EmptyTab
          emoji="🔗"
          title="Conecta tu wallet Stellar"
          text="Necesitas una wallet Stellar vinculada a tu perfil para consultar o emitir credenciales SBT"
        />
      );
  }
}
