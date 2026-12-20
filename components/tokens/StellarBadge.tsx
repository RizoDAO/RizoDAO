import { ExternalLink } from "lucide-react";

const CONTRACT_ID = process.env.NEXT_PUBLIC_LOYALTY_CONTRACT_ID ?? "";
const shortContractId = CONTRACT_ID
  ? `${CONTRACT_ID.slice(0, 8)}…${CONTRACT_ID.slice(-6)}`
  : "";

export function StellarBadge() {
  return (
    <div className="mt-8 border border-[#D7CCC8] rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#EFEBE9] flex items-center justify-center text-base">
          ⚡
        </div>
        <div>
          <p className="text-xs font-semibold text-[#6D4C41]">Powered by Stellar</p>
          <p className="text-xs text-[#A1887F] mt-0.5">
            Tus puntos están registrados en Stellar blockchain
          </p>
          {shortContractId && (
            <p className="text-xs text-[#BCAAA4] font-mono mt-0.5">
              Smart contract: {shortContractId}
            </p>
          )}
        </div>
      </div>
      {CONTRACT_ID && (
        <a
          href={`https://stellar.expert/explorer/testnet/contract/${CONTRACT_ID}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-[#8D6E63] hover:underline shrink-0 flex items-center gap-1"
        >
          Ver contrato en Stellar Expert
          <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}
