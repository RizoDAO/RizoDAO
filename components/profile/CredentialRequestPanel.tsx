import { CREDENTIAL_TYPES, type CredentialType } from "@/lib/sbtContract";
import { CREDENTIAL_METADATA } from "@/components/profile/credentialMetadata";

type CredentialRequestPanelProps = {
  selectedType: CredentialType;
  requestedTypes: Set<CredentialType>;
  requesting: boolean;
  onSelect: (type: CredentialType) => void;
  onRequest: () => void;
};

export function CredentialRequestPanel({
  selectedType, requestedTypes, requesting, onSelect, onRequest,
}: CredentialRequestPanelProps) {
  return (
    <div className="bg-white rounded-2xl border border-[#D7CCC8] p-4 mb-6">
      <label className="block text-xs text-[#A1887F] mb-2">Tipo de credencial</label>
      <div className="flex gap-3 flex-wrap">
        <select
          value={selectedType}
          onChange={(e) => onSelect(e.target.value as CredentialType)}
          className="min-w-56 rounded-xl border border-[#D7CCC8] bg-[#FAF8F5] px-3 py-2 text-sm text-[#3E2723] focus:outline-none focus:ring-2 focus:ring-[#8D6E63]/20"
        >
          {CREDENTIAL_TYPES.map((type) => (
            <option key={type} value={type} disabled={requestedTypes.has(type)}>
              {CREDENTIAL_METADATA[type].label}
              {requestedTypes.has(type) ? " (ya obtenida)" : ""}
            </option>
          ))}
        </select>
        <button
          onClick={onRequest}
          disabled={requesting}
          className="bg-[#8D6E63] text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-[#6D4C41] transition-colors disabled:opacity-60"
        >
          {requesting ? "Emitiendo..." : "Emitir credencial"}
        </button>
      </div>
    </div>
  );
}
