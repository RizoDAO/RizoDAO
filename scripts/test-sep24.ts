/**
 * Standalone test: SEP-10 auth + SEP-24 deposit initiation
 * Uses the testnet secret key directly (NOT Freighter) — test only.
 */
import * as StellarSdk from "@stellar/stellar-sdk";
import {
  requestSep10Challenge,
  validateChallenge,
  submitSignedChallenge,
  initiateSep24Deposit,
  NETWORK_PASSPHRASE,
} from "../lib/sep24";

const SECRET = process.env.TEST_SECRET_KEY!;
if (!SECRET) {
  console.error("Set TEST_SECRET_KEY env var");
  process.exit(1);
}

async function main() {
  const kp = StellarSdk.Keypair.fromSecret(SECRET);
  const publicKey = kp.publicKey();
  console.log("Account:", publicKey);

  // 1. SEP-10 challenge
  console.log("\n[1] Requesting SEP-10 challenge...");
  const challenge = await requestSep10Challenge(publicKey);
  console.log("    Got challenge, network:", challenge.network_passphrase);

  // 2. Validate challenge
  console.log("\n[2] Validating challenge...");
  validateChallenge(
    challenge.transaction,
    challenge.network_passphrase,
    publicKey
  );
  console.log("    Challenge valid ✅");

  // 3. Sign challenge
  console.log("\n[3] Signing challenge...");
  const tx = StellarSdk.TransactionBuilder.fromXDR(
    challenge.transaction,
    challenge.network_passphrase
  ) as StellarSdk.Transaction;
  tx.sign(kp);
  const signedXdr = tx.toXDR();
  console.log("    Signed ✅");

  // 4. Submit → JWT
  console.log("\n[4] Submitting signed challenge...");
  const jwt = await submitSignedChallenge(signedXdr);
  console.log("    Got JWT (length):", jwt.length);

  // 5. Initiate SEP-24 deposit (100 MXN → ~5.26 USDC)
  console.log("\n[5] Initiating SEP-24 deposit...");
  const deposit = await initiateSep24Deposit(jwt, publicKey, 100, "SRT");
  console.log("    Transaction ID:", deposit.id);
  console.log("    Interactive URL:", deposit.url);
  console.log("\n✅ Flow works! Open the URL above in a browser to complete KYC.");
}

main().catch((err) => {
  console.error("\n❌ FAILED:", err.message);
  process.exit(1);
});
