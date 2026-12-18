"use client";

import { useState } from "react";
import { Send, Wallet } from "lucide-react";
import type { CredentialType } from "@/lib/sbtContract";
import { useCredentials } from "@/hooks/useCredentials";
import { CredentialRequestPanel } from "@/components/profile/CredentialRequestPanel";
import { CredentialsList } from "@/components/profile/CredentialsList";

type CredentialsTabProps = {
  walletAddress?: string | null;
};

export default function CredentialsTab({ walletAddress }: CredentialsTabProps) {
  const {
    credentials, loading, requesting, feedback, rpcError, retry, requestedTypes, requestCredential,
  } = useCredentials(walletAddress);
  const [selectedType, setSelectedType] = useState<CredentialType>("curl_specialist");
  const [showRequestPanel, setShowRequestPanel] = useState(false);

  const canRequest = Boolean(walletAddress);

  const handleRequest = async () => {
    const issued = await requestCredential(selectedType);
    if (issued) setShowRequestPanel(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-8 h-8 border-2 border-[#8D6E63] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-sm text-[#A1887F]">Consultando credenciales on-chain...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E1F5EE] px-2.5 py-1 text-xs font-medium text-[#0F6E56] mb-2">
            <Wallet className="w-3.5 h-3.5" />
            SBT / Web3
          </span>
          <h2
            className="text-lg font-bold text-[#3E2723]"
            style={{ fontFamily: "var(--font-playfair)" }}
          >
            Credenciales verificadas
          </h2>
        </div>
        <button
          onClick={() => setShowRequestPanel((prev) => !prev)}
          disabled={!canRequest}
          className="inline-flex items-center gap-2 bg-[#8D6E63] text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-[#6D4C41] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
          Solicitar credencial
        </button>
      </div>

      {showRequestPanel && (
        <CredentialRequestPanel
          selectedType={selectedType}
          requestedTypes={requestedTypes}
          requesting={requesting}
          onSelect={setSelectedType}
          onRequest={handleRequest}
        />
      )}

      {feedback && <p className="text-sm text-[#6D4C41] mb-4">{feedback}</p>}

      <CredentialsList
        credentials={credentials}
        rpcError={rpcError}
        hasWallet={Boolean(walletAddress)}
        onRetry={retry}
      />
    </div>
  );
}
