/**
 * sep24.ts
 * Servicio para integración SEP-24 (depósito interactivo) con testanchor.stellar.org.
 * Flujo: SEP-10 auth → SEP-24 deposit interactive → polling de estado.
 */

import * as StellarSdk from "@stellar/stellar-sdk";

// ─── Configuración del ancla (testanchor.stellar.org) ────────────────────────

export const ANCHOR_DOMAIN = "testanchor.stellar.org";
export const WEB_AUTH_ENDPOINT = "https://testanchor.stellar.org/auth";
export const TRANSFER_SERVER_SEP24 = "https://testanchor.stellar.org/sep24";
export const ANCHOR_SIGNING_KEY =
  "GCHLHDBOKG2JWMJQBTLSL5XG6NO7ESXI2TAQKZXCXWXB5WI2X6W233PR";
export const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;

// ─── Tipos ────────────────────────────────────────────────────────────────────

export interface Sep10Challenge {
  transaction: string;
  network_passphrase: string;
}

export interface Sep24DepositResponse {
  type: "interactive_customer_info_needed";
  url: string;
  id: string;
}

export interface Sep24TransactionStatus {
  id: string;
  status:
    | "incomplete"
    | "pending_user_transfer_start"
    | "pending_anchor"
    | "pending_stellar"
    | "pending_trust"
    | "pending_user"
    | "completed"
    | "error"
    | "expired"
    | "refunded";
  status_eta?: number;
  more_info_url?: string;
  amount_in?: string;
  amount_out?: string;
  message?: string;
}

// ─── SEP-10: Autenticación ────────────────────────────────────────────────────

/**
 * Solicita un challenge SEP-10 al ancla para la cuenta del usuario.
 */
export async function requestSep10Challenge(
  publicKey: string
): Promise<Sep10Challenge> {
  const url = `${WEB_AUTH_ENDPOINT}?account=${encodeURIComponent(publicKey)}`;
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(
      `No se pudo obtener el desafío de autenticación (${res.status})`
    );
  }

  return res.json();
}

/**
 * Valida el challenge SEP-10 usando WebAuth.readChallengeTx.
 * Confirma que el challenge fue creado para la cuenta correcta.
 */
export function validateChallenge(
  challengeXdr: string,
  networkPassphrase: string,
  clientPublicKey: string
): void {
  const result = StellarSdk.WebAuth.readChallengeTx(
    challengeXdr,
    ANCHOR_SIGNING_KEY,
    networkPassphrase,
    ANCHOR_DOMAIN,
    ANCHOR_DOMAIN
  );

  if (result.clientAccountID !== clientPublicKey) {
    throw new Error(
      "El desafío de autenticación no corresponde a tu cuenta."
    );
  }
}

/**
 * Envía el challenge firmado al ancla y obtiene el JWT.
 */
export async function submitSignedChallenge(
  signedXdr: string
): Promise<string> {
  const res = await fetch(WEB_AUTH_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transaction: signedXdr }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `Error al autenticar con el ancla (${res.status}): ${text.slice(0, 200)}`
    );
  }

  const data = await res.json();
  if (!data.token) {
    throw new Error("El ancla no devolvió un token de autenticación.");
  }

  return data.token;
}

// ─── SEP-24: Depósito interactivo ─────────────────────────────────────────────

/**
 * Inicia un depósito interactivo SEP-24.
 * Devuelve la URL interactiva y el ID de transacción para polling.
 */
export async function initiateSep24Deposit(
  jwt: string,
  publicKey: string,
  amountMxn: number,
  assetCode: string = "USDC"
): Promise<Sep24DepositResponse> {
  // Convertir MXN a USDC (tasa aproximada usada en checkout: 19 MXN = 1 USDC)
  const amountUsdc = (amountMxn / 19).toFixed(2);

  const res = await fetch(`${TRANSFER_SERVER_SEP24}/transactions/deposit/interactive`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      asset_code: assetCode,
      account: publicKey,
      amount: amountUsdc,
      lang: "es",
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `No se pudo iniciar el depósito (${res.status}): ${text.slice(0, 200)}`
    );
  }

  const data = await res.json();
  if (!data.url || !data.id) {
    throw new Error("El ancla no devolvió la URL interactiva.");
  }

  return data;
}

/**
 * Consulta el estado de una transacción SEP-24.
 */
export async function getSep24Transaction(
  jwt: string,
  transactionId: string
): Promise<Sep24TransactionStatus> {
  const res = await fetch(
    `${TRANSFER_SERVER_SEP24}/transaction?id=${encodeURIComponent(transactionId)}`,
    {
      headers: { Authorization: `Bearer ${jwt}` },
    }
  );

  if (!res.ok) {
    throw new Error(`Error al consultar el estado (${res.status})`);
  }

  const data = await res.json();
  const tx = data.transaction;
  if (!tx) {
    throw new Error("El ancla no devolvió datos de la transacción.");
  }

  return tx;
}

// ─── Mapeo de estados a mensajes en español ──────────────────────────────────

export function statusToSpanish(status: Sep24TransactionStatus["status"]): string {
  const map: Record<string, string> = {
    incomplete: "Completa el formulario en la ventana del ancla",
    pending_user_transfer_start: "Esperando tu transferencia SPEI...",
    pending_anchor: "El ancla está procesando tu depósito...",
    pending_stellar: "Enviando USDC a tu cuenta...",
    pending_trust: "Configurando tu cuenta para recibir USDC...",
    pending_user: "Esperando tu acción...",
    completed: "¡Recarga exitosa! Tu saldo USDC se actualizó",
    error: "Ocurrió un error. Intenta de nuevo",
    expired: "La sesión expiró. Inicia de nuevo",
    refunded: "El depósito fue reembolsado",
  };
  return map[status] ?? "Procesando...";
}

// ─── Polling con timeout ─────────────────────────────────────────────────────

export async function pollTransactionUntilDone(
  jwt: string,
  transactionId: string,
  onStatus: (status: Sep24TransactionStatus) => void,
  intervalMs = 5000,
  timeoutMs = 30 * 60 * 1000
): Promise<Sep24TransactionStatus> {
  const start = Date.now();
  const terminal = ["completed", "error", "expired", "refunded"];

  while (Date.now() - start < timeoutMs) {
    const tx = await getSep24Transaction(jwt, transactionId);
    onStatus(tx);

    if (terminal.includes(tx.status)) {
      return tx;
    }

    await new Promise((r) => setTimeout(r, intervalMs));
  }

  throw new Error("Tiempo de espera agotado. Verifica el estado más tarde.");
}
