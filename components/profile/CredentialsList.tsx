import { AlertTriangle, BadgeCheck, RefreshCw } from "lucide-react";
import CredentialCard from "@/components/profesionales/CredentialCard";
import type { CredentialRecord } from "@/lib/sbtContract";
import { CREDENTIAL_METADATA } from "@/components/profile/credentialMetadata";

type CredentialsListProps = {
  credentials: CredentialRecord[];
  rpcError: string | null;
  hasWallet: boolean;
  onRetry: () => void;
};

/** Three distinguishable states: RPC error, no credentials yet, verified badges. */
export function CredentialsList({ credentials, rpcError, hasWallet, onRetry }: CredentialsListProps) {
  // Estado 1: error de conexión con Soroban RPC
  if (rpcError) {
    return (
      <div
        role="alert"
        className="bg-white rounded-2xl border border-[#E9B4AC] py-12 px-6 text-center"
      >
        <div className="w-12 h-12 mx-auto rounded-xl bg-[#FBEAF2] border border-[#E9B4AC] flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6 text-[#B3261E]" />
        </div>
        <p
          className="text-base font-semibold text-[#3E2723]"
          style={{ fontFamily: "var(--font-playfair)" }}
        >
          RPC Connection Error
        </p>
        <p className="text-sm text-[#A1887F] mt-1">{rpcError}</p>
        <button
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 bg-[#8D6E63] text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-[#6D4C41] transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Reintentar
        </button>
      </div>
    );
  }

  // Estado 2: sin credenciales emitidas
  if (credentials.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#D7CCC8] py-16 px-6 text-center">
        <div className="w-12 h-12 mx-auto rounded-xl bg-[#EFEBE9] border border-[#D7CCC8] flex items-center justify-center mb-4">
          <BadgeCheck className="w-6 h-6 text-[#8D6E63]" />
        </div>
        <p
          className="text-base font-semibold text-[#3E2723]"
          style={{ fontFamily: "var(--font-playfair)" }}
        >
          Aun no tienes credenciales verificadas
        </p>
        <p className="text-sm text-[#A1887F] mt-1">
          {hasWallet
            ? "Solicita tu primera certificacion y destaca tu especializacion para toda la comunidad."
            : "Conecta una wallet Stellar para consultar y solicitar credenciales SBT."}
        </p>
      </div>
    );
  }

  // Estado 3: badges SBT verificados on-chain
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {credentials.map((credential) => {
        const meta = CREDENTIAL_METADATA[credential.credentialType];
        const Icon = meta.icon;
        return (
          <CredentialCard
            key={credential.id || `${credential.credentialType}-${credential.issuedAt}`}
            specialization={meta.label}
            dateObtained={credential.issuedAt}
            icon={<Icon className="w-5 h-5" />}
            verified={credential.verified}
          />
        );
      })}
    </div>
  );
}
