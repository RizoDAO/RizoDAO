/**
 * lib/stellarConfig.ts
 * Single source of truth for Stellar network configuration.
 *
 * Set STELLAR_NETWORK=testnet (default) or STELLAR_NETWORK=mainnet in your
 * environment to switch all Stellar clients at once.
 */

import { Networks } from "@stellar/stellar-sdk";

export type StellarNetwork = "testnet" | "mainnet";

const network = (process.env.STELLAR_NETWORK ?? "testnet").toLowerCase() as StellarNetwork;

if (network !== "testnet" && network !== "mainnet") {
  throw new Error(
    `Invalid STELLAR_NETWORK value "${process.env.STELLAR_NETWORK}". Must be "testnet" or "mainnet".`
  );
}

export const IS_MAINNET = network === "mainnet";

// ─── Horizon ──────────────────────────────────────────────────────────────────

export const HORIZON_URL: string = IS_MAINNET
  ? "https://horizon.stellar.org"
  : "https://horizon-testnet.stellar.org";

// ─── Soroban RPC ──────────────────────────────────────────────────────────────

export const SOROBAN_RPC_URL: string = IS_MAINNET
  ? "https://soroban.stellar.org"
  : "https://soroban-testnet.stellar.org";

// ─── Network passphrase ───────────────────────────────────────────────────────

export const NETWORK_PASSPHRASE: string = IS_MAINNET
  ? Networks.PUBLIC
  : Networks.TESTNET;

// ─── USDC issuer ─────────────────────────────────────────────────────────────

/**
 * Circle's official USDC issuer on each network.
 *
 * Testnet:  https://stellar.expert/explorer/testnet/asset/USDC-GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5
 * Mainnet:  https://stellar.expert/explorer/public/asset/USDC-GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN
 */
export const USDC_ISSUER: string = IS_MAINNET
  ? "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN"
  : "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

// ─── Block explorer ───────────────────────────────────────────────────────────

export const EXPLORER_BASE_URL: string = IS_MAINNET
  ? "https://stellar.expert/explorer/public"
  : "https://stellar.expert/explorer/testnet";

export function getTxExplorerUrl(txHash: string): string {
  return `${EXPLORER_BASE_URL}/tx/${txHash}`;
}

// ─── Friendbot ────────────────────────────────────────────────────────────────

/**
 * Funds a new account with the Stellar Friendbot. Only available on testnet;
 * this function is a no-op (returns false) when STELLAR_NETWORK=mainnet.
 */
export async function fundWithFriendbot(publicKey: string): Promise<boolean> {
  if (IS_MAINNET) {
    console.warn("[stellarConfig] fundWithFriendbot is disabled on mainnet.");
    return false;
  }
  try {
    const res = await fetch(
      `https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`
    );
    return res.ok;
  } catch {
    return false;
  }
}
