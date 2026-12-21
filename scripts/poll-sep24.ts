import * as StellarSdk from "@stellar/stellar-sdk";
import {
  requestSep10Challenge,
  validateChallenge,
  submitSignedChallenge,
  getSep24Transaction,
  statusToSpanish,
  NETWORK_PASSPHRASE,
} from "../lib/sep24";

const SECRET = process.env.TEST_SECRET_KEY!;
const TX_ID = process.env.TX_ID!;

async function main() {
  const kp = StellarSdk.Keypair.fromSecret(SECRET);
  const publicKey = kp.publicKey();

  const challenge = await requestSep10Challenge(publicKey);
  validateChallenge(challenge.transaction, challenge.network_passphrase, publicKey);
  const tx = StellarSdk.TransactionBuilder.fromXDR(
    challenge.transaction,
    challenge.network_passphrase
  ) as StellarSdk.Transaction;
  tx.sign(kp);
  const jwt = await submitSignedChallenge(tx.toXDR());

  const status = await getSep24Transaction(jwt, TX_ID);
  console.log("Status:", status.status);
  console.log("Spanish:", statusToSpanish(status.status));
  console.log("Amount out:", status.amount_out);
  console.log("Stellar TX:", (status as any).stellar_transaction_id);
}

main().catch((err) => {
  console.error("FAILED:", err.message);
  process.exit(1);
});
