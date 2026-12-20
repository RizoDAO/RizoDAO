"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CredentialRecord, CredentialType } from "@/lib/sbtContract";

/**
 * Reads a stylist's SBT credentials from /api/credentials and issues new ones.
 * `rpcError` is kept apart from "no credentials" so the UI can tell a Soroban
 * RPC outage from an empty wallet.
 */
export function useCredentials(walletAddress: string | null | undefined) {
  const [credentials, setCredentials] = useState<CredentialRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [rpcError, setRpcError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const fetchCredentials = async () => {
      if (!walletAddress) {
        setCredentials([]);
        setRpcError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setRpcError(null);
      try {
        const res = await fetch(
          `/api/credentials?wallet=${encodeURIComponent(walletAddress)}`
        );
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          if (!cancelled) {
            setCredentials([]);
            setRpcError(
              (data as { error?: string }).error ??
                "No pudimos conectar con la red Soroban."
            );
          }
          return;
        }

        if (!cancelled) {
          setCredentials(Array.isArray(data.credentials) ? data.credentials : []);
        }
      } catch {
        if (!cancelled) {
          setCredentials([]);
          setRpcError("No pudimos conectar con la red Soroban.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void fetchCredentials();
    return () => {
      cancelled = true;
    };
  }, [walletAddress, reloadKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  const requestedTypes = useMemo(
    () => new Set(credentials.map((credential) => credential.credentialType)),
    [credentials]
  );

  /** Resolves true when the credential was issued on-chain. */
  const requestCredential = async (credentialType: CredentialType) => {
    if (!walletAddress || requesting) return false;

    setRequesting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet: walletAddress,
          credentialType,
        }),
      });

      if (!res.ok) {
        throw new Error("Solicitud no iniciada");
      }

      setFeedback("Credencial emitida on-chain. Recargando tus credenciales...");
      retry();
      return true;
    } catch {
      setFeedback("No pudimos emitir la credencial. Intenta de nuevo.");
      return false;
    } finally {
      setRequesting(false);
    }
  };

  return { credentials, loading, requesting, feedback, rpcError, retry, requestedTypes, requestCredential };
}
