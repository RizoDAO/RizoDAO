import { Leaf, Palette, Sparkles, Wind } from "lucide-react";
import type { CredentialType } from "@/lib/sbtContract";

export const CREDENTIAL_METADATA: Record<
  CredentialType,
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  curl_specialist: { label: "Especialista en Rizos", icon: Sparkles },
  natural_hair: { label: "Cabello Natural", icon: Leaf },
  loc_stylist: { label: "Estilista de Locs", icon: Wind },
  color_specialist: { label: "Especialista en Color", icon: Palette },
};
